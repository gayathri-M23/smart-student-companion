"""Database query and serialization helpers for users and student profiles."""

import json
from typing import Any, Dict, List, Optional

from database import get_db_connection


def serialize_user(row: Any) -> Dict[str, Any]:
    """Convert a users DB row into a safe API dictionary (never exposes password_hash)."""
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "username": row["username"],
        "email": row["email"],
        "role": row["role"],
        "rules_accepted": bool(row["rules_accepted"]),
        "rules_accepted_at": row["rules_accepted_at"],
        "onboarding_completed": bool(row["onboarding_completed"]),
        "created_at": row["created_at"],
    }


def _parse_json_list(raw: Optional[str]) -> List[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except (TypeError, ValueError):
        return []


def serialize_profile(row: Any) -> Optional[Dict[str, Any]]:
    """Convert a student_profiles DB row into an API dictionary."""
    if not row:
        return None
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "full_name": row["full_name"],
        "age": row["age"],
        "date_of_birth": row["date_of_birth"],
        "preferred_language": row["preferred_language"],
        "city": row["city"],
        "mobile_number": row["mobile_number"],
        "is_minor": bool(row["is_minor"]),
        "parent_contact_number": row["parent_contact_number"] or "",
        "parent_consent_confirmed": bool(row["parent_consent_confirmed"]),
        "education_level": row["education_level"],
        "learning_group": row["learning_group"],
        "school_or_college_name": row["school_or_college_name"],
        "current_class_or_year": row["current_class_or_year"],
        "course_or_domain": row["course_or_domain"] or "",
        "degree": row["degree"] or "",
        "department": row["department"] or "",
        "current_semester": row["current_semester"] or "",
        "subjects": _parse_json_list(row["subjects"]),
        "interests": _parse_json_list(row["interests"]),
        "total_points": row["total_points"],
        "current_streak": row["current_streak"] if "current_streak" in row.keys() else 0,
        "longest_streak": row["longest_streak"] if "longest_streak" in row.keys() else 0,
        "last_checkin_date": row["last_checkin_date"] if "last_checkin_date" in row.keys() else None,
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def get_profile_by_user_id(user_id: int) -> Optional[Dict[str, Any]]:
    """Fetch a student's profile by user_id."""
    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()
    return serialize_profile(row)


def get_group_history_by_user_id(user_id: int) -> List[Dict[str, Any]]:
    """Fetch a student's learning group transition history ordered newest first."""
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, previous_group, new_group, previous_class_or_year, new_class_or_year, changed_at
            FROM student_group_history
            WHERE user_id = ?
            ORDER BY id DESC
            """,
            (user_id,),
        ).fetchall()
    return [dict(r) for r in rows]
