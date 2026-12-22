"""Career Guidance, Grade 12 Support, and College Student Support API routes."""

import json
from typing import Any, Dict, List, Optional

from flask import Blueprint, g, jsonify, request

from database import get_db_connection
from models.student_model import get_profile_by_user_id
from services.auth_service import token_required
from services.guidance_data import (
    CAREER_DOMAINS,
    COLLEGE_SUPPORT_CONTENT,
    GRADE12_COLLEGES,
    GRADE12_ENCOURAGEMENT,
    GRADE12_GUIDANCE,
)

guidance_bp = Blueprint("guidance", __name__, url_prefix="/api/guidance")

VALID_ASSIGNMENT_STATUSES = {"pending", "in_progress", "submitted"}


def _parse_json_list(raw: Optional[str]) -> List[str]:
    if not raw:
        return []
    try:
        val = json.loads(raw)
        return val if isinstance(val, list) else []
    except (TypeError, ValueError):
        return []


def _to_float_or_none(val: Any) -> Optional[float]:
    if val is None or val == "":
        return None
    try:
        num = float(val)
        return max(0.0, min(100.0, num))
    except (TypeError, ValueError):
        return None


def _compute_recommended_domains(prefs: Dict[str, Any]) -> List[str]:
    selected = set(prefs.get("preferred_domains") or [])
    haystack = " ".join(
        [
            prefs.get("interests_text", ""),
            prefs.get("favourite_subjects", ""),
            prefs.get("future_ambitions", ""),
            prefs.get("skills_to_develop", ""),
        ]
    ).lower()

    keyword_map = {
        "engineering": ["math", "physics", "mechanical", "civil", "electronics", "engineer", "robotics"],
        "medical": ["biology", "doctor", "medical", "health", "pharma", "nursing", "chemistry"],
        "arts_science": ["science", "history", "literature", "psychology", "economics", "research", "arts"],
        "commerce": ["commerce", "account", "finance", "business", "ca", "bank", "tax"],
        "law": ["law", "legal", "advocate", "clat", "constitution", "policy"],
        "design": ["design", "draw", "paint", "ui", "ux", "art", "creative", "fashion", "animation"],
        "technology": ["coding", "python", "software", "computer", "ai", "data", "tech", "cyber"],
        "government": ["upsc", "ias", "government", "civil service", "defence", "nda", "ssc"],
        "other_professional": ["architect", "hotel", "media", "journalism", "sports", "aviation"],
    }

    scored = []
    for domain in CAREER_DOMAINS:
        did = domain["id"]
        score = 5 if did in selected else 0
        for kw in keyword_map.get(did, []):
            if kw in haystack:
                score += 1
        if score > 0:
            scored.append((score, did))

    scored.sort(key=lambda item: item[0], reverse=True)
    return [did for _, did in scored[:4]]


@guidance_bp.route("/career", methods=["GET"])
@token_required
def get_career_guidance():
    """Return career preferences, all 9 career domains, and personalized recommendations."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id) or {}

    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM career_preferences WHERE user_id = ?", (user_id,)
        ).fetchone()

    if row:
        preferences = {
            "interests_text": row["interests_text"],
            "favourite_subjects": row["favourite_subjects"],
            "preferred_domains": _parse_json_list(row["preferred_domains"]),
            "future_ambitions": row["future_ambitions"],
            "skills_to_develop": row["skills_to_develop"],
            "updated_at": row["updated_at"],
        }
    else:
        preferences = {
            "interests_text": ", ".join(profile.get("interests") or []),
            "favourite_subjects": ", ".join(profile.get("subjects") or []),
            "preferred_domains": [],
            "future_ambitions": "",
            "skills_to_develop": "",
            "updated_at": None,
        }

    return jsonify(
        {
            "preferences": preferences,
            "recommended_domain_ids": _compute_recommended_domains(preferences),
            "domains": CAREER_DOMAINS,
        }
    ), 200


@guidance_bp.route("/career/preferences", methods=["POST"])
@token_required
def save_career_preferences():
    """Save the student's career interests, subjects, preferred domains, and ambitions."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}

    interests_text = (data.get("interests_text") or "").strip()
    favourite_subjects = (data.get("favourite_subjects") or "").strip()
    preferred_domains = data.get("preferred_domains") or []
    if not isinstance(preferred_domains, list):
        preferred_domains = []
    valid_ids = {d["id"] for d in CAREER_DOMAINS}
    cleaned_domains = [d for d in preferred_domains if d in valid_ids]
    future_ambitions = (data.get("future_ambitions") or "").strip()
    skills_to_develop = (data.get("skills_to_develop") or "").strip()

    with get_db_connection() as conn:
        conn.execute(
            """
            INSERT INTO career_preferences (
                user_id, interests_text, favourite_subjects, preferred_domains,
                future_ambitions, skills_to_develop, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) DO UPDATE SET
                interests_text = excluded.interests_text,
                favourite_subjects = excluded.favourite_subjects,
                preferred_domains = excluded.preferred_domains,
                future_ambitions = excluded.future_ambitions,
                skills_to_develop = excluded.skills_to_develop,
                updated_at = CURRENT_TIMESTAMP
            """,
            (
                user_id,
                interests_text,
                favourite_subjects,
                json.dumps(cleaned_domains),
                future_ambitions,
                skills_to_develop,
            ),
        )
        conn.commit()

    prefs = {
        "interests_text": interests_text,
        "favourite_subjects": favourite_subjects,
        "preferred_domains": cleaned_domains,
        "future_ambitions": future_ambitions,
        "skills_to_develop": skills_to_develop,
    }
    return jsonify(
        {
            "message": "Career preferences saved and recommendations updated.",
            "preferences": prefs,
            "recommended_domain_ids": _compute_recommended_domains(prefs),
        }
    ), 200


def _calculate_cutoffs(g12: Dict[str, Any]) -> Dict[str, Any]:
    """Compute transparent estimated cut-offs without guaranteeing admission."""
    math_m = g12.get("math_mark")
    phys_m = g12.get("physics_mark")
    chem_m = g12.get("chemistry_mark")
    bio_m = g12.get("biology_mark")

    eng_cutoff = None
    if math_m is not None and phys_m is not None and chem_m is not None:
        eng_cutoff = round(math_m + (phys_m + chem_m) / 2.0, 2)

    pcb_avg = None
    if bio_m is not None and phys_m is not None and chem_m is not None:
        pcb_avg = round((phys_m + chem_m + bio_m) / 3.0, 2)

    return {
        "engineering_cutoff_200": eng_cutoff,
        "medical_pcb_percentage": pcb_avg,
        "overall_percentage": g12.get("total_percentage"),
    }


def _build_grade12_response(g12: Dict[str, Any]) -> Dict[str, Any]:
    cutoffs = _calculate_cutoffs(g12)
    preferred = set(g12.get("preferred_domains") or [])

    if preferred:
        suggested = [c for c in GRADE12_COLLEGES if c["domain"] in preferred]
        if not suggested:
            suggested = GRADE12_COLLEGES
    else:
        suggested = GRADE12_COLLEGES

    return {
        "grade12_profile": g12,
        "estimates": cutoffs,
        "encouragement": GRADE12_ENCOURAGEMENT,
        "guidance": GRADE12_GUIDANCE,
        "suggested_colleges": suggested,
        "all_colleges": GRADE12_COLLEGES,
    }


@guidance_bp.route("/grade12", methods=["GET"])
@token_required
def get_grade12_support():
    """Fetch Grade 12 results status, estimated cut-offs, college comparisons, and guidance."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM grade12_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()

    if row:
        g12 = {
            "results_released": bool(row["results_released"]),
            "stream": row["stream"],
            "math_mark": row["math_mark"],
            "physics_mark": row["physics_mark"],
            "chemistry_mark": row["chemistry_mark"],
            "biology_mark": row["biology_mark"],
            "extra_subject_mark": row["extra_subject_mark"],
            "total_percentage": row["total_percentage"],
            "preferred_courses": row["preferred_courses"],
            "preferred_domains": _parse_json_list(row["preferred_domains"]),
        }
    else:
        g12 = {
            "results_released": False,
            "stream": "science_pcm",
            "math_mark": None,
            "physics_mark": None,
            "chemistry_mark": None,
            "biology_mark": None,
            "extra_subject_mark": None,
            "total_percentage": None,
            "preferred_courses": "",
            "preferred_domains": ["engineering"],
        }

    return jsonify(_build_grade12_response(g12)), 200


@guidance_bp.route("/grade12", methods=["POST"])
@token_required
def save_grade12_support():
    """Save Grade 12 board results/marks and recalculate estimated cut-offs & college suggestions."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}

    results_released = bool(data.get("results_released"))
    stream = (data.get("stream") or "science_pcm").strip()
    math_mark = _to_float_or_none(data.get("math_mark")) if results_released else None
    physics_mark = _to_float_or_none(data.get("physics_mark")) if results_released else None
    chemistry_mark = _to_float_or_none(data.get("chemistry_mark")) if results_released else None
    biology_mark = _to_float_or_none(data.get("biology_mark")) if results_released else None
    extra_subject_mark = _to_float_or_none(data.get("extra_subject_mark")) if results_released else None
    total_percentage = _to_float_or_none(data.get("total_percentage")) if results_released else None

    preferred_courses = (data.get("preferred_courses") or "").strip()
    preferred_domains = data.get("preferred_domains") or []
    if not isinstance(preferred_domains, list):
        preferred_domains = []

    with get_db_connection() as conn:
        conn.execute(
            """
            INSERT INTO grade12_profiles (
                user_id, results_released, stream, math_mark, physics_mark,
                chemistry_mark, biology_mark, extra_subject_mark, total_percentage,
                preferred_courses, preferred_domains, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) DO UPDATE SET
                results_released = excluded.results_released,
                stream = excluded.stream,
                math_mark = excluded.math_mark,
                physics_mark = excluded.physics_mark,
                chemistry_mark = excluded.chemistry_mark,
                biology_mark = excluded.biology_mark,
                extra_subject_mark = excluded.extra_subject_mark,
                total_percentage = excluded.total_percentage,
                preferred_courses = excluded.preferred_courses,
                preferred_domains = excluded.preferred_domains,
                updated_at = CURRENT_TIMESTAMP
            """,
            (
                user_id,
                1 if results_released else 0,
                stream,
                math_mark,
                physics_mark,
                chemistry_mark,
                biology_mark,
                extra_subject_mark,
                total_percentage,
                preferred_courses,
                json.dumps(preferred_domains),
            ),
        )
        conn.commit()

    g12 = {
        "results_released": results_released,
        "stream": stream,
        "math_mark": math_mark,
        "physics_mark": physics_mark,
        "chemistry_mark": chemistry_mark,
        "biology_mark": biology_mark,
        "extra_subject_mark": extra_subject_mark,
        "total_percentage": total_percentage,
        "preferred_courses": preferred_courses,
        "preferred_domains": preferred_domains,
    }
    payload = _build_grade12_response(g12)
    payload["message"] = "Grade 12 details saved and guidance updated."
    return jsonify(payload), 200


@guidance_bp.route("/college", methods=["GET"])
@token_required
def get_college_support():
    """Return college academic profile, semester assignments, and placement/internship prep."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Please complete onboarding first."}), 404

    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, subject, title, due_date, status, notes, created_at
            FROM college_assignments
            WHERE user_id = ?
            ORDER BY CASE WHEN status = 'submitted' THEN 1 ELSE 0 END,
                     COALESCE(due_date, '9999-12-31') ASC,
                     id DESC
            """,
            (user_id,),
        ).fetchall()

    return jsonify(
        {
            "academic_profile": {
                "education_level": profile["education_level"],
                "learning_group": profile["learning_group"],
                "college_name": profile["school_or_college_name"],
                "degree": profile["degree"],
                "department": profile["department"],
                "domain": profile["course_or_domain"],
                "academic_year": profile["current_class_or_year"],
                "semester": profile["current_semester"],
                "subjects": profile["subjects"],
            },
            "assignments": [dict(r) for r in rows],
            "resources": COLLEGE_SUPPORT_CONTENT,
        }
    ), 200


@guidance_bp.route("/college/assignments", methods=["POST"])
@token_required
def add_college_assignment():
    """Add a college semester assignment to track."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    subject = (data.get("subject") or "").strip()
    title = (data.get("title") or "").strip()
    due_date = (data.get("due_date") or "").strip() or None
    notes = (data.get("notes") or "").strip()

    if len(subject) < 2 or len(title) < 3:
        return jsonify(
            {"error": "Please enter both a subject name and assignment title."}
        ), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO college_assignments (user_id, subject, title, due_date, status, notes)
            VALUES (?, ?, ?, ?, 'pending', ?)
            """,
            (user_id, subject, title, due_date, notes),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM college_assignments WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()

    return jsonify({"message": "Assignment added.", "assignment": dict(row)}), 201


@guidance_bp.route("/college/assignments/<int:assignment_id>", methods=["PUT"])
@token_required
def update_college_assignment(assignment_id: int):
    """Update assignment status (`pending`, `in_progress`, `submitted`)."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    status = (data.get("status") or "").strip()
    if status not in VALID_ASSIGNMENT_STATUSES:
        return jsonify({"error": "Invalid assignment status."}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            "UPDATE college_assignments SET status = ? WHERE id = ? AND user_id = ?",
            (status, assignment_id, user_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": "Assignment not found."}), 404
        row = conn.execute(
            "SELECT * FROM college_assignments WHERE id = ?", (assignment_id,)
        ).fetchone()

    return jsonify({"assignment": dict(row)}), 200


@guidance_bp.route("/college/assignments/<int:assignment_id>", methods=["DELETE"])
@token_required
def delete_college_assignment(assignment_id: int):
    """Delete a college assignment."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM college_assignments WHERE id = ? AND user_id = ?",
            (assignment_id, user_id),
        )
        conn.commit()
    if cursor.rowcount == 0:
        return jsonify({"error": "Assignment not found."}), 404
    return jsonify({"message": "Assignment removed."}), 200
