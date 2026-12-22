"""Student onboarding, profile management, and automatic learning group routes."""

from datetime import date, datetime
import json
import os
import re
from typing import Any, Dict, List, Tuple

from flask import Blueprint, g, jsonify, request

from database import BASE_DIR, get_db_connection
from models.student_model import (
    get_group_history_by_user_id,
    get_profile_by_user_id,
    serialize_user,
)
from services.auth_service import token_required, verify_password
from services.group_service import (
    EDUCATION_LEVEL_GROUPS,
    assign_learning_group,
    is_valid_education_level,
)
from services.rewards_service import (
    get_point_transactions,
    get_recent_activities,
    get_user_achievements,
    sync_milestone_achievements,
)

student_bp = Blueprint("student", __name__, url_prefix="/api/student")

PHONE_DIGITS_MIN = 7
PHONE_DIGITS_MAX = 15


def _digits_only(value: str) -> str:
    return re.sub(r"\D", "", value or "")


def _calculate_age_from_dob(dob_str: str) -> int:
    dob = datetime.strptime(dob_str, "%Y-%m-%d").date()
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def _normalize_string_list(raw: Any) -> List[str]:
    if isinstance(raw, list):
        items = [str(item).strip() for item in raw if str(item).strip()]
    elif isinstance(raw, str):
        items = [part.strip() for part in raw.split(",") if part.strip()]
    else:
        items = []
    # Deduplicate preserving order
    seen = set()
    unique_items = []
    for item in items:
        key = item.lower()
        if key not in seen:
            seen.add(key)
            unique_items.append(item)
    return unique_items


def validate_profile_payload(data: Dict[str, Any]) -> Tuple[Dict[str, str], Dict[str, Any]]:
    """Validate student onboarding/profile fields and return (errors, cleaned_data)."""
    errors: Dict[str, str] = {}

    full_name = (data.get("full_name") or "").strip()
    if len(full_name) < 2 or len(full_name) > 100:
        errors["full_name"] = "Full name must be between 2 and 100 characters."

    dob_str = (data.get("date_of_birth") or "").strip()
    computed_age = None
    if not dob_str:
        errors["date_of_birth"] = "Date of birth is required."
    else:
        try:
            dob_date = datetime.strptime(dob_str, "%Y-%m-%d").date()
            if dob_date > date.today():
                errors["date_of_birth"] = "Date of birth cannot be in the future."
            else:
                computed_age = _calculate_age_from_dob(dob_str)
        except ValueError:
            errors["date_of_birth"] = "Please enter a valid date of birth (YYYY-MM-DD)."

    raw_age = data.get("age")
    parsed_age = None
    try:
        parsed_age = int(raw_age)
        if parsed_age < 3 or parsed_age > 100:
            errors["age"] = "Age must be between 3 and 100."
    except (TypeError, ValueError):
        errors["age"] = "Please enter a valid numeric age."

    if parsed_age is not None and computed_age is not None and abs(parsed_age - computed_age) > 1:
        errors["age"] = "Age does not match the entered date of birth."

    effective_age = computed_age if computed_age is not None else (parsed_age or 18)
    is_minor = effective_age < 18

    preferred_language = (data.get("preferred_language") or "").strip()
    if not preferred_language:
        errors["preferred_language"] = "Please select your preferred language."

    city = (data.get("city") or "").strip()
    if len(city) < 2:
        errors["city"] = "Please enter your city."

    mobile_number = (data.get("mobile_number") or "").strip()
    mobile_digits = _digits_only(mobile_number)
    if len(mobile_digits) < PHONE_DIGITS_MIN or len(mobile_digits) > PHONE_DIGITS_MAX:
        errors["mobile_number"] = "Please enter a valid mobile number (7–15 digits)."

    parent_contact_number = (data.get("parent_contact_number") or "").strip()
    parent_consent_confirmed = bool(data.get("parent_consent_confirmed"))
    if is_minor:
        parent_digits = _digits_only(parent_contact_number)
        if len(parent_digits) < PHONE_DIGITS_MIN or len(parent_digits) > PHONE_DIGITS_MAX:
            errors["parent_contact_number"] = (
                "Parent/guardian contact number is required for students under 18."
            )
        if not parent_consent_confirmed:
            errors["parent_consent_confirmed"] = (
                "Parent/guardian consent confirmation is required for students under 18."
            )

    education_level = (data.get("education_level") or "").strip()
    if not is_valid_education_level(education_level):
        errors["education_level"] = "Please select a valid current education level."

    school_or_college_name = (data.get("school_or_college_name") or "").strip()
    if len(school_or_college_name) < 2:
        errors["school_or_college_name"] = "Please enter your school, college, or institution name."

    current_class_or_year = (data.get("current_class_or_year") or "").strip()
    if not current_class_or_year:
        errors["current_class_or_year"] = "Please enter your current class, grade, or academic year."

    course_or_domain = (data.get("course_or_domain") or "").strip()
    if education_level in ("grade_11_to_12", "completed_grade_12", "college", "graduate") and not course_or_domain:
        errors["course_or_domain"] = "Please specify your stream, course, or domain."

    degree = (data.get("degree") or "").strip()
    department = (data.get("department") or "").strip()
    current_semester = (data.get("current_semester") or "").strip()
    subjects = _normalize_string_list(data.get("subjects"))

    if education_level == "college":
        if not degree:
            errors["degree"] = "Please enter your degree (e.g., B.E., B.Sc., B.Com.)."
        if not department:
            errors["department"] = "Please enter your department."
        if not current_semester:
            errors["current_semester"] = "Please enter your current semester."

    interests = _normalize_string_list(data.get("interests"))
    if not interests:
        errors["interests"] = "Please select or add at least one interest."

    cleaned = {
        "full_name": full_name,
        "age": parsed_age if parsed_age is not None else effective_age,
        "date_of_birth": dob_str,
        "preferred_language": preferred_language,
        "city": city,
        "mobile_number": mobile_number,
        "is_minor": 1 if is_minor else 0,
        "parent_contact_number": parent_contact_number if is_minor else "",
        "parent_consent_confirmed": 1 if (is_minor and parent_consent_confirmed) else 0,
        "education_level": education_level,
        "school_or_college_name": school_or_college_name,
        "current_class_or_year": current_class_or_year,
        "course_or_domain": course_or_domain,
        "degree": degree,
        "department": department,
        "current_semester": current_semester,
        "subjects": json.dumps(subjects),
        "interests": json.dumps(interests),
    }
    return errors, cleaned


def _update_profile_row(
    conn: Any, user_id: int, cleaned: Dict[str, Any], learning_group: str
) -> None:
    """Update an existing student_profiles row while preserving total_points."""
    conn.execute(
        """
        UPDATE student_profiles
        SET full_name = ?, age = ?, date_of_birth = ?, preferred_language = ?,
            city = ?, mobile_number = ?, is_minor = ?, parent_contact_number = ?,
            parent_consent_confirmed = ?, education_level = ?, learning_group = ?,
            school_or_college_name = ?, current_class_or_year = ?, course_or_domain = ?,
            degree = ?, department = ?, current_semester = ?, subjects = ?, interests = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
        """,
        (
            cleaned["full_name"],
            cleaned["age"],
            cleaned["date_of_birth"],
            cleaned["preferred_language"],
            cleaned["city"],
            cleaned["mobile_number"],
            cleaned["is_minor"],
            cleaned["parent_contact_number"],
            cleaned["parent_consent_confirmed"],
            cleaned["education_level"],
            learning_group,
            cleaned["school_or_college_name"],
            cleaned["current_class_or_year"],
            cleaned["course_or_domain"],
            cleaned["degree"],
            cleaned["department"],
            cleaned["current_semester"],
            cleaned["subjects"],
            cleaned["interests"],
            user_id,
        ),
    )


@student_bp.route("/onboarding", methods=["POST"])
@token_required
def complete_onboarding():
    """Save initial student onboarding information and assign automatic learning group."""
    user = g.current_user
    if not user["rules_accepted"]:
        return jsonify(
            {"error": "Please accept the platform Rules & Guidelines before completing onboarding."}
        ), 403

    data = request.get_json(silent=True) or {}
    errors, cleaned = validate_profile_payload(data)
    if errors:
        return jsonify({"error": "Please fix the highlighted profile fields.", "errors": errors}), 400

    learning_group = assign_learning_group(cleaned["education_level"])
    user_id = user["id"]

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id, learning_group, current_class_or_year FROM student_profiles WHERE user_id = ?",
            (user_id,),
        ).fetchone()

        if existing:
            _update_profile_row(conn, user_id, cleaned, learning_group)
            if (
                existing["learning_group"] != learning_group
                or existing["current_class_or_year"] != cleaned["current_class_or_year"]
            ):
                conn.execute(
                    """
                    INSERT INTO student_group_history (
                        user_id, previous_group, new_group, previous_class_or_year, new_class_or_year
                    )
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        user_id,
                        existing["learning_group"],
                        learning_group,
                        existing["current_class_or_year"],
                        cleaned["current_class_or_year"],
                    ),
                )
        else:
            conn.execute(
                """
                INSERT INTO student_profiles (
                    user_id, full_name, age, date_of_birth, preferred_language,
                    city, mobile_number, is_minor, parent_contact_number,
                    parent_consent_confirmed, education_level, learning_group,
                    school_or_college_name, current_class_or_year, course_or_domain,
                    degree, department, current_semester, subjects, interests
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    cleaned["full_name"],
                    cleaned["age"],
                    cleaned["date_of_birth"],
                    cleaned["preferred_language"],
                    cleaned["city"],
                    cleaned["mobile_number"],
                    cleaned["is_minor"],
                    cleaned["parent_contact_number"],
                    cleaned["parent_consent_confirmed"],
                    cleaned["education_level"],
                    learning_group,
                    cleaned["school_or_college_name"],
                    cleaned["current_class_or_year"],
                    cleaned["course_or_domain"],
                    cleaned["degree"],
                    cleaned["department"],
                    cleaned["current_semester"],
                    cleaned["subjects"],
                    cleaned["interests"],
                ),
            )
            conn.execute(
                """
                INSERT INTO student_group_history (
                    user_id, previous_group, new_group, previous_class_or_year, new_class_or_year
                )
                VALUES (?, NULL, ?, NULL, ?)
                """,
                (user_id, learning_group, cleaned["current_class_or_year"]),
            )

        conn.execute(
            """
            UPDATE users
            SET full_name = ?, onboarding_completed = 1, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (cleaned["full_name"], user_id),
        )

        # Seed starter learning progress trackers if none exist yet
        existing_progress = conn.execute(
            "SELECT COUNT(*) AS cnt FROM learning_progress WHERE user_id = ?", (user_id,)
        ).fetchone()
        if existing_progress and existing_progress["cnt"] == 0:
            starter_subjects = _normalize_string_list(data.get("subjects"))
            if not starter_subjects:
                starter_subjects = _normalize_string_list(data.get("interests"))[:3]
            if not starter_subjects:
                starter_subjects = ["Core Studies", "Problem Solving"]
            for subj in starter_subjects[:4]:
                conn.execute(
                    """
                    INSERT INTO learning_progress (user_id, subject_name, target_units, completed_units)
                    VALUES (?, ?, 10, 0)
                    """,
                    (user_id, subj),
                )

        sync_milestone_achievements(conn, user_id)
        conn.commit()
        updated_user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

    return jsonify(
        {
            "message": f"Onboarding complete! You have been placed in {learning_group}.",
            "user": serialize_user(updated_user),
            "profile": get_profile_by_user_id(user_id),
            "group_history": get_group_history_by_user_id(user_id),
        }
    ), 200


@student_bp.route("/profile", methods=["GET"])
@token_required
def get_profile():
    """Fetch the authenticated student's private profile and group transition history."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Student onboarding has not been completed yet."}), 404

    return jsonify(
        {
            "profile": profile,
            "group_history": get_group_history_by_user_id(user_id),
        }
    ), 200


@student_bp.route("/profile", methods=["PUT"])
@token_required
def update_profile():
    """Update student profile and automatically update learning group while preserving points & history."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()

    if not existing:
        return jsonify({"error": "Complete onboarding before updating your profile."}), 404

    errors, cleaned = validate_profile_payload(data)
    if errors:
        return jsonify({"error": "Please fix the highlighted profile fields.", "errors": errors}), 400

    new_group = assign_learning_group(cleaned["education_level"])
    previous_group = existing["learning_group"]
    previous_class = existing["current_class_or_year"]
    group_changed = (
        previous_group != new_group or previous_class != cleaned["current_class_or_year"]
    )

    with get_db_connection() as conn:
        _update_profile_row(conn, user_id, cleaned, new_group)

        if group_changed:
            conn.execute(
                """
                INSERT INTO student_group_history (
                    user_id, previous_group, new_group, previous_class_or_year, new_class_or_year
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    previous_group,
                    new_group,
                    previous_class,
                    cleaned["current_class_or_year"],
                ),
            )

        conn.execute(
            """
            UPDATE users
            SET full_name = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (cleaned["full_name"], user_id),
        )
        sync_milestone_achievements(conn, user_id)
        conn.commit()
        updated_user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

    message = (
        f"Profile updated! Learning group updated to {new_group} with your points and history preserved."
        if previous_group != new_group
        else "Profile updated successfully."
    )
    return jsonify(
        {
            "message": message,
            "user": serialize_user(updated_user),
            "profile": get_profile_by_user_id(user_id),
            "group_history": get_group_history_by_user_id(user_id),
        }
    ), 200


@student_bp.route("/dashboard", methods=["GET"])
@token_required
def get_dashboard_summary():
    """Return personalized student dashboard data: profile, points, achievements, progress, and recent activities."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Please complete onboarding first."}), 404

    today_iso = date.today().isoformat()
    with get_db_connection() as conn:
        sync_milestone_achievements(conn, user_id)
        conn.commit()
        achievements = get_user_achievements(conn, user_id)
        transactions = get_point_transactions(conn, user_id, limit=10)
        recent_activities = get_recent_activities(conn, user_id, limit=8)
        progress_rows = conn.execute(
            """
            SELECT id, subject_name, target_units, completed_units, updated_at
            FROM learning_progress
            WHERE user_id = ?
            ORDER BY id ASC
            """,
            (user_id,),
        ).fetchall()

        group_peers_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM student_profiles WHERE learning_group = ?",
            (profile["learning_group"],),
        ).fetchone()["cnt"]

        class_rank_row = conn.execute(
            """
            SELECT COUNT(*) + 1 AS rank_pos
            FROM student_profiles
            WHERE learning_group = ? AND total_points > ?
            """,
            (profile["learning_group"], profile["total_points"]),
        ).fetchone()

        pending_tasks_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM study_tasks WHERE user_id = ? AND status = 'pending'",
            (user_id,),
        ).fetchone()["cnt"]
        completed_tasks_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM study_tasks WHERE user_id = ? AND status = 'completed'",
            (user_id,),
        ).fetchone()["cnt"]
        passed_quizzes_count = conn.execute(
            "SELECT COUNT(DISTINCT quiz_id) AS cnt FROM quiz_attempts WHERE user_id = ? AND passed = 1",
            (user_id,),
        ).fetchone()["cnt"]

    progress_items = []
    total_target = 0
    total_done = 0
    for row in progress_rows:
        target = max(1, row["target_units"])
        done = min(target, max(0, row["completed_units"]))
        total_target += target
        total_done += done
        progress_items.append(
            {
                "id": row["id"],
                "subject_name": row["subject_name"],
                "target_units": target,
                "completed_units": done,
                "percent": round((done / target) * 100),
                "updated_at": row["updated_at"],
            }
        )

    overall_progress_pct = round((total_done / total_target) * 100) if total_target > 0 else 0
    unlocked_count = sum(1 for a in achievements if a["unlocked"])

    return jsonify(
        {
            "user": serialize_user(g.current_user),
            "profile": profile,
            "checked_in_today": profile.get("last_checkin_date") == today_iso,
            "stats": {
                "total_points": profile["total_points"],
                "current_streak": profile["current_streak"],
                "longest_streak": profile["longest_streak"],
                "unlocked_achievements": unlocked_count,
                "total_achievements": len(achievements),
                "overall_progress_pct": overall_progress_pct,
                "group_member_count": group_peers_count,
                "class_rank": class_rank_row["rank_pos"] if class_rank_row else 1,
                "pending_tasks_count": pending_tasks_count,
                "completed_tasks_count": completed_tasks_count,
                "passed_quizzes_count": passed_quizzes_count,
            },
            "achievements": achievements,
            "learning_progress": progress_items,
            "recent_activities": recent_activities,
            "point_transactions": transactions,
        }
    ), 200


@student_bp.route("/groups", methods=["GET"])
@token_required
def get_student_groups():
    """Return all platform learning groups, verified counts, safe peers in current group, and history."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Please complete onboarding first."}), 404

    with get_db_connection() as conn:
        count_rows = conn.execute(
            """
            SELECT education_level, learning_group, COUNT(*) AS member_count
            FROM student_profiles
            GROUP BY education_level, learning_group
            """
        ).fetchall()
        counts_by_level = {r["education_level"]: r["member_count"] for r in count_rows}

        peer_rows = conn.execute(
            """
            SELECT sp.user_id, u.username, sp.full_name, sp.current_class_or_year,
                   sp.total_points, sp.current_streak
            FROM student_profiles sp
            JOIN users u ON u.id = sp.user_id
            WHERE sp.learning_group = ?
            ORDER BY sp.total_points DESC, sp.id ASC
            LIMIT 30
            """,
            (profile["learning_group"],),
        ).fetchall()

    groups_catalog = [
        {
            "key": key,
            "name": name,
            "member_count": counts_by_level.get(key, 0),
            "is_current": key == profile["education_level"],
        }
        for key, name in EDUCATION_LEVEL_GROUPS.items()
    ]

    safe_peers = [
        {
            "username": r["username"],
            "full_name": r["full_name"],
            "current_class_or_year": r["current_class_or_year"],
            "total_points": r["total_points"],
            "current_streak": r["current_streak"],
            "is_current_user": r["user_id"] == user_id,
        }
        for r in peer_rows
    ]

    return jsonify(
        {
            "current_group": profile["learning_group"],
            "education_level": profile["education_level"],
            "current_class_or_year": profile["current_class_or_year"],
            "groups": groups_catalog,
            "peers": safe_peers,
            "group_history": get_group_history_by_user_id(user_id),
        }
    ), 200


@student_bp.route("/promote-group", methods=["POST"])
@token_required
def promote_student_group():
    """Quickly update a student's education level / class while preserving points and history."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    new_level = (data.get("education_level") or "").strip()
    new_class_or_year = (data.get("current_class_or_year") or "").strip()

    errors = {}
    if not is_valid_education_level(new_level):
        errors["education_level"] = "Please select a valid education level."
    if not new_class_or_year:
        errors["current_class_or_year"] = "Please enter your updated class or academic year."
    if errors:
        return jsonify({"error": "Please fix the highlighted fields.", "errors": errors}), 400

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT learning_group, current_class_or_year, total_points FROM student_profiles WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if not existing:
            return jsonify({"error": "Complete onboarding first."}), 404

        new_group = assign_learning_group(new_level)
        previous_group = existing["learning_group"]
        previous_class = existing["current_class_or_year"]

        conn.execute(
            """
            UPDATE student_profiles
            SET education_level = ?, learning_group = ?, current_class_or_year = ?, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ?
            """,
            (new_level, new_group, new_class_or_year, user_id),
        )

        if previous_group != new_group or previous_class != new_class_or_year:
            conn.execute(
                """
                INSERT INTO student_group_history (
                    user_id, previous_group, new_group, previous_class_or_year, new_class_or_year
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (user_id, previous_group, new_group, previous_class, new_class_or_year),
            )

        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

    return jsonify(
        {
            "message": f"Updated to {new_group} ({new_class_or_year}). Your {existing['total_points']} points and history were preserved!",
            "profile": get_profile_by_user_id(user_id),
            "group_history": get_group_history_by_user_id(user_id),
            "newly_unlocked": newly_unlocked,
        }
    ), 200


@student_bp.route("/progress", methods=["POST"])
@token_required
def add_learning_progress():
    """Add a subject or skill learning progress tracker."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    subject_name = (data.get("subject_name") or "").strip()

    try:
        target_units = int(data.get("target_units", 10))
    except (TypeError, ValueError):
        target_units = 0

    if len(subject_name) < 2:
        return jsonify({"error": "Subject or skill name must be at least 2 characters."}), 400
    if target_units < 1 or target_units > 100:
        return jsonify({"error": "Target units must be between 1 and 100."}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO learning_progress (user_id, subject_name, target_units, completed_units)
            VALUES (?, ?, ?, 0)
            """,
            (user_id, subject_name, target_units),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, subject_name, target_units, completed_units, updated_at FROM learning_progress WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()

    item = dict(row)
    item["percent"] = 0
    return jsonify({"message": "Learning tracker added.", "item": item}), 201


@student_bp.route("/progress/<int:progress_id>", methods=["PUT"])
@token_required
def update_learning_progress(progress_id: int):
    """Update completed units for a student's learning progress tracker."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id, target_units, completed_units FROM learning_progress WHERE id = ? AND user_id = ?",
            (progress_id, user_id),
        ).fetchone()
        if not existing:
            return jsonify({"error": "Learning tracker not found."}), 404

        try:
            completed = int(data.get("completed_units", existing["completed_units"]))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid completed units count."}), 400

        target = existing["target_units"]
        completed = max(0, min(target, completed))
        conn.execute(
            """
            UPDATE learning_progress
            SET completed_units = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
            """,
            (completed, progress_id, user_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT id, subject_name, target_units, completed_units, updated_at FROM learning_progress WHERE id = ?",
            (progress_id,),
        ).fetchone()

    item = dict(updated)
    item["percent"] = round((item["completed_units"] / max(1, item["target_units"])) * 100)
    return jsonify({"item": item}), 200


@student_bp.route("/progress/<int:progress_id>", methods=["DELETE"])
@token_required
def delete_learning_progress(progress_id: int):
    """Delete one of the student's learning progress trackers."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM learning_progress WHERE id = ? AND user_id = ?",
            (progress_id, user_id),
        )
        conn.commit()
    if cursor.rowcount == 0:
        return jsonify({"error": "Learning tracker not found."}), 404
    return jsonify({"message": "Learning tracker removed."}), 200


@student_bp.route("/export-data", methods=["GET"])
@token_required
def export_student_data():
    """Export all personal and learning data belonging to the authenticated student."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        payload = {
            "exported_at": datetime.utcnow().isoformat() + "Z",
            "user": serialize_user(g.current_user),
            "profile": get_profile_by_user_id(user_id),
            "group_history": get_group_history_by_user_id(user_id),
            "study_tasks": [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM study_tasks WHERE user_id = ?", (user_id,)
                ).fetchall()
            ],
            "point_transactions": [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM point_transactions WHERE user_id = ?", (user_id,)
                ).fetchall()
            ],
            "quiz_attempts": [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM quiz_attempts WHERE user_id = ?", (user_id,)
                ).fetchall()
            ],
            "report_cards": [
                dict(r)
                for r in conn.execute(
                    "SELECT id, exam_title, academic_term, institution_name, score_summary, status, awarded_points, submitted_at FROM report_cards WHERE user_id = ?",
                    (user_id,),
                ).fetchall()
            ],
            "support_tickets": [
                dict(r)
                for r in conn.execute(
                    "SELECT id, category, subject, message, status, admin_reply, created_at FROM support_tickets WHERE user_id = ?",
                    (user_id,),
                ).fetchall()
            ],
        }
    return jsonify(payload), 200


@student_bp.route("/account", methods=["DELETE"])
@token_required
def delete_student_account():
    """Permanently delete the authenticated student's account, files, and personal records."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    password = data.get("password") or ""

    if not password:
        return jsonify({"error": "Please enter your password to confirm account deletion."}), 400

    with get_db_connection() as conn:
        user_row = conn.execute(
            "SELECT id, role, password_hash FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not user_row or not verify_password(user_row["password_hash"], password):
            return jsonify({"error": "Incorrect password. Account was not deleted."}), 401
        if user_row["role"] == "admin":
            return jsonify({"error": "Administrator accounts cannot be self-deleted here."}), 403

        rc_files = conn.execute(
            "SELECT stored_filename FROM report_cards WHERE user_id = ? AND stored_filename != ''",
            (user_id,),
        ).fetchall()

        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
        conn.commit()

    upload_dir = os.path.join(BASE_DIR, "uploads", "report_cards")
    for rf in rc_files:
        safe_name = os.path.basename(rf["stored_filename"])
        path = os.path.join(upload_dir, safe_name)
        if os.path.isfile(path):
            try:
                os.remove(path)
            except OSError:
                pass

    return jsonify({"message": "Your account and personal records have been permanently deleted."}), 200
