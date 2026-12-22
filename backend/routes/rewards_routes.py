"""Points, streaks, achievements, leaderboards, and report-card submission routes."""

from datetime import date, timedelta
import os
import uuid

from flask import Blueprint, g, jsonify, request
from werkzeug.utils import secure_filename

from database import BASE_DIR, get_db_connection
from models.student_model import get_profile_by_user_id
from services.auth_service import token_required
from services.rewards_service import (
    award_points,
    get_point_transactions,
    get_user_achievements,
    sync_milestone_achievements,
)

rewards_bp = Blueprint("rewards", __name__, url_prefix="/api/rewards")

UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "report_cards")
ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg"}
MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB


def _allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def _serialize_report_card(row) -> dict:
    return {
        "id": row["id"],
        "exam_title": row["exam_title"],
        "academic_term": row["academic_term"],
        "institution_name": row["institution_name"],
        "score_summary": row["score_summary"],
        "remarks": row["remarks"],
        "original_filename": row["original_filename"],
        "status": row["status"],
        "awarded_points": row["awarded_points"],
        "reviewer_notes": row["reviewer_notes"],
        "submitted_at": row["submitted_at"],
        "reviewed_at": row["reviewed_at"],
    }


@rewards_bp.route("/overview", methods=["GET"])
@token_required
def rewards_overview():
    """Return student's points, streaks, achievements, point ledger, and report cards."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Please complete onboarding first."}), 404

    today_iso = date.today().isoformat()
    with get_db_connection() as conn:
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()
        achievements = get_user_achievements(conn, user_id)
        transactions = get_point_transactions(conn, user_id, limit=30)
        rc_rows = conn.execute(
            "SELECT * FROM report_cards WHERE user_id = ? ORDER BY id DESC",
            (user_id,),
        ).fetchall()

    return jsonify(
        {
            "total_points": profile["total_points"],
            "current_streak": profile["current_streak"],
            "longest_streak": profile["longest_streak"],
            "last_checkin_date": profile["last_checkin_date"],
            "checked_in_today": profile["last_checkin_date"] == today_iso,
            "achievements": achievements,
            "newly_unlocked": newly_unlocked,
            "transactions": transactions,
            "report_cards": [_serialize_report_card(r) for r in rc_rows],
        }
    ), 200


@rewards_bp.route("/daily-checkin", methods=["POST"])
@token_required
def daily_checkin():
    """Award +10 verified points once per day for a genuine learning reflection."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    reflection = (data.get("reflection") or "").strip()
    subject = (data.get("subject") or "").strip()

    if len(reflection) < 10:
        return jsonify(
            {
                "error": "Please write at least 10 characters describing what you learned today.",
                "errors": {
                    "reflection": "Write at least 10 characters describing today's study progress."
                },
            }
        ), 400

    today = date.today()
    today_iso = today.isoformat()
    yesterday_iso = (today - timedelta(days=1)).isoformat()

    with get_db_connection() as conn:
        profile_row = conn.execute(
            "SELECT current_streak, longest_streak, last_checkin_date FROM student_profiles WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if not profile_row:
            return jsonify({"error": "Please complete onboarding first."}), 404

        if profile_row["last_checkin_date"] == today_iso:
            return jsonify(
                {"error": "You have already completed today's verified learning check-in."}
            ), 409

        if profile_row["last_checkin_date"] == yesterday_iso:
            new_streak = profile_row["current_streak"] + 1
        else:
            new_streak = 1

        new_longest = max(profile_row["longest_streak"], new_streak)
        conn.execute(
            """
            UPDATE student_profiles
            SET current_streak = ?, longest_streak = ?, last_checkin_date = ?, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ?
            """,
            (new_streak, new_longest, today_iso, user_id),
        )

        title = (
            f"Daily Learning Check-In ({subject})"
            if subject
            else "Daily Learning Check-In"
        )
        award_points(
            conn,
            user_id=user_id,
            activity_type="daily_checkin",
            title=title,
            points=10,
            notes=reflection[:240],
        )
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

        achievements = get_user_achievements(conn, user_id)
        transactions = get_point_transactions(conn, user_id, limit=30)

    updated_profile = get_profile_by_user_id(user_id)
    return jsonify(
        {
            "message": f"Great job! +10 verified points awarded. Current streak: {new_streak} day(s).",
            "profile": updated_profile,
            "newly_unlocked": newly_unlocked,
            "achievements": achievements,
            "transactions": transactions,
        }
    ), 200


@rewards_bp.route("/leaderboards", methods=["GET"])
@token_required
def get_leaderboards():
    """Return class-wise (learning group) and city-wise leaderboards without private contact info."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Please complete onboarding first."}), 404

    def _build_ranked_list(rows) -> list:
        ranked = []
        for idx, row in enumerate(rows, start=1):
            ranked.append(
                {
                    "rank": idx,
                    "username": row["username"],
                    "full_name": row["full_name"],
                    "learning_group": row["learning_group"],
                    "current_class_or_year": row["current_class_or_year"],
                    "city": row["city"],
                    "total_points": row["total_points"],
                    "current_streak": row["current_streak"],
                    "is_current_user": row["user_id"] == user_id,
                }
            )
        return ranked

    with get_db_connection() as conn:
        class_rows = conn.execute(
            """
            SELECT sp.user_id, u.username, sp.full_name, sp.learning_group,
                   sp.current_class_or_year, sp.city, sp.total_points, sp.current_streak
            FROM student_profiles sp
            JOIN users u ON u.id = sp.user_id
            WHERE sp.learning_group = ?
            ORDER BY sp.total_points DESC, sp.current_streak DESC, sp.id ASC
            LIMIT 25
            """,
            (profile["learning_group"],),
        ).fetchall()

        city_rows = conn.execute(
            """
            SELECT sp.user_id, u.username, sp.full_name, sp.learning_group,
                   sp.current_class_or_year, sp.city, sp.total_points, sp.current_streak
            FROM student_profiles sp
            JOIN users u ON u.id = sp.user_id
            WHERE LOWER(sp.city) = LOWER(?)
            ORDER BY sp.total_points DESC, sp.current_streak DESC, sp.id ASC
            LIMIT 25
            """,
            (profile["city"],),
        ).fetchall()

    return jsonify(
        {
            "learning_group": profile["learning_group"],
            "city": profile["city"],
            "class_leaderboard": _build_ranked_list(class_rows),
            "city_leaderboard": _build_ranked_list(city_rows),
        }
    ), 200


@rewards_bp.route("/report-cards", methods=["GET"])
@token_required
def list_report_cards():
    """List the authenticated student's submitted report cards."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM report_cards WHERE user_id = ? ORDER BY id DESC",
            (user_id,),
        ).fetchall()
    return jsonify({"report_cards": [_serialize_report_card(r) for r in rows]}), 200


@rewards_bp.route("/report-cards", methods=["POST"])
@token_required
def submit_report_card():
    """Submit a report card for verification (multipart file or structured details)."""
    user_id = g.current_user["id"]

    if request.content_type and "multipart/form-data" in request.content_type:
        form = request.form
        uploaded_file = request.files.get("document")
    else:
        form = request.get_json(silent=True) or {}
        uploaded_file = None

    exam_title = (form.get("exam_title") or "").strip()
    academic_term = (form.get("academic_term") or "").strip()
    institution_name = (form.get("institution_name") or "").strip()
    score_summary = (form.get("score_summary") or "").strip()
    remarks = (form.get("remarks") or "").strip()

    errors = {}
    if len(exam_title) < 2:
        errors["exam_title"] = "Please enter the exam or report card title."
    if len(academic_term) < 2:
        errors["academic_term"] = "Please enter the academic term or year."
    if len(institution_name) < 2:
        errors["institution_name"] = "Please enter the school or college name."
    if not score_summary:
        errors["score_summary"] = "Please enter your overall score, grade, or percentage."

    stored_filename = ""
    original_filename = ""
    if uploaded_file and uploaded_file.filename:
        safe_orig = secure_filename(uploaded_file.filename)
        if not _allowed_file(safe_orig):
            errors["document"] = "Only PDF, PNG, JPG, or JPEG files are allowed."
        else:
            file_bytes = uploaded_file.read()
            if len(file_bytes) > MAX_FILE_SIZE_BYTES:
                errors["document"] = "File size must be 2 MB or less."
            else:
                os.makedirs(UPLOAD_DIR, exist_ok=True)
                ext = safe_orig.rsplit(".", 1)[1].lower()
                stored_filename = f"{user_id}_{uuid.uuid4().hex}.{ext}"
                original_filename = safe_orig
                with open(os.path.join(UPLOAD_DIR, stored_filename), "wb") as fh:
                    fh.write(file_bytes)

    if errors:
        return jsonify({"error": "Please fix the highlighted fields.", "errors": errors}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO report_cards (
                user_id, exam_title, academic_term, institution_name,
                score_summary, remarks, stored_filename, original_filename, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (
                user_id,
                exam_title,
                academic_term,
                institution_name,
                score_summary,
                remarks,
                stored_filename,
                original_filename,
            ),
        )
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()
        row = conn.execute(
            "SELECT * FROM report_cards WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()

    return jsonify(
        {
            "message": "Report card submitted for verification. Points will be awarded once reviewed.",
            "report_card": _serialize_report_card(row),
            "newly_unlocked": newly_unlocked,
        }
    ), 201
