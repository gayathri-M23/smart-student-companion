"""Administrator dashboard routes protected by @admin_required."""

import json
import os
import re
from typing import Any

from flask import Blueprint, g, jsonify, request, send_from_directory

from database import BASE_DIR, get_db_connection
from services.auth_service import admin_required
from services.group_service import assign_learning_group, is_valid_education_level
from services.rewards_service import award_points, sync_milestone_achievements

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

REPORT_CARD_DIR = os.path.join(BASE_DIR, "uploads", "report_cards")


def _slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "_", (text or "").lower()).strip("_")
    return cleaned[:48] or "item"


def _log_admin_action(
    conn: Any, admin_id: int, action: str, target_type: str, target_id: Any, details: str = ""
) -> None:
    conn.execute(
        """
        INSERT INTO admin_audit_logs (admin_user_id, action, target_type, target_id, details)
        VALUES (?, ?, ?, ?, ?)
        """,
        (admin_id, action, target_type, str(target_id), details[:500]),
    )


@admin_bp.route("/overview", methods=["GET"])
@admin_required
def admin_overview():
    """Return platform summary counts, recent activity, and admin audit logs."""
    with get_db_connection() as conn:
        stats = {
            "total_students": conn.execute(
                "SELECT COUNT(*) AS cnt FROM users WHERE role = 'student'"
            ).fetchone()["cnt"],
            "onboarded_students": conn.execute(
                "SELECT COUNT(*) AS cnt FROM users WHERE role = 'student' AND onboarding_completed = 1"
            ).fetchone()["cnt"],
            "minor_students": conn.execute(
                "SELECT COUNT(*) AS cnt FROM student_profiles WHERE is_minor = 1"
            ).fetchone()["cnt"],
            "pending_report_cards": conn.execute(
                "SELECT COUNT(*) AS cnt FROM report_cards WHERE status = 'pending'"
            ).fetchone()["cnt"],
            "open_support_tickets": conn.execute(
                "SELECT COUNT(*) AS cnt FROM support_tickets WHERE status != 'resolved'"
            ).fetchone()["cnt"],
            "total_quizzes": conn.execute("SELECT COUNT(*) AS cnt FROM quizzes").fetchone()["cnt"],
            "total_materials": conn.execute(
                "SELECT COUNT(*) AS cnt FROM study_materials"
            ).fetchone()["cnt"],
            "total_challenges": conn.execute(
                "SELECT COUNT(*) AS cnt FROM platform_challenges"
            ).fetchone()["cnt"],
        }

        group_breakdown = [
            dict(r)
            for r in conn.execute(
                """
                SELECT learning_group, COUNT(*) AS count
                FROM student_profiles
                GROUP BY learning_group
                ORDER BY count DESC
                """
            ).fetchall()
        ]

        recent_transactions = [
            dict(r)
            for r in conn.execute(
                """
                SELECT pt.id, u.username, pt.activity_type, pt.title, pt.points, pt.created_at
                FROM point_transactions pt
                JOIN users u ON u.id = pt.user_id
                ORDER BY pt.id DESC
                LIMIT 15
                """
            ).fetchall()
        ]

        audit_logs = [
            dict(r)
            for r in conn.execute(
                """
                SELECT al.id, u.username AS admin_username, al.action, al.target_type,
                       al.target_id, al.details, al.created_at
                FROM admin_audit_logs al
                JOIN users u ON u.id = al.admin_user_id
                ORDER BY al.id DESC
                LIMIT 20
                """
            ).fetchall()
        ]

    return jsonify(
        {
            "stats": stats,
            "group_breakdown": group_breakdown,
            "recent_transactions": recent_transactions,
            "audit_logs": audit_logs,
        }
    ), 200


@admin_bp.route("/students", methods=["GET"])
@admin_required
def list_students():
    """Return registered students and their learning group/points without exposing password hashes."""
    search = (request.args.get("q") or "").strip()
    query = """
        SELECT u.id AS user_id, u.full_name, u.username, u.email, u.rules_accepted,
               u.onboarding_completed, u.created_at,
               sp.education_level, sp.learning_group, sp.current_class_or_year,
               sp.school_or_college_name, sp.city, sp.is_minor,
               COALESCE(sp.total_points, 0) AS total_points,
               COALESCE(sp.current_streak, 0) AS current_streak
        FROM users u
        LEFT JOIN student_profiles sp ON sp.user_id = u.id
        WHERE u.role = 'student'
    """
    params = []
    if search:
        like = f"%{search}%"
        query += " AND (u.username LIKE ? OR u.full_name LIKE ? OR sp.learning_group LIKE ? OR sp.city LIKE ?)"
        params.extend([like, like, like, like])
    query += " ORDER BY u.id DESC"

    with get_db_connection() as conn:
        rows = conn.execute(query, tuple(params)).fetchall()

    students = [
        {
            "user_id": r["user_id"],
            "full_name": r["full_name"],
            "username": r["username"],
            "email": r["email"],
            "rules_accepted": bool(r["rules_accepted"]),
            "onboarding_completed": bool(r["onboarding_completed"]),
            "education_level": r["education_level"],
            "learning_group": r["learning_group"] or "Not onboarded",
            "current_class_or_year": r["current_class_or_year"] or "-",
            "school_or_college_name": r["school_or_college_name"] or "-",
            "city": r["city"] or "-",
            "is_minor": bool(r["is_minor"]) if r["is_minor"] is not None else False,
            "total_points": r["total_points"],
            "current_streak": r["current_streak"],
            "created_at": r["created_at"],
        }
        for r in rows
    ]
    return jsonify({"students": students}), 200


@admin_bp.route("/students/<int:student_user_id>/group", methods=["PUT"])
@admin_required
def admin_update_student_group(student_user_id: int):
    """Move a student to an updated education level/group while preserving points and history."""
    data = request.get_json(silent=True) or {}
    new_level = (data.get("education_level") or "").strip()
    new_class = (data.get("current_class_or_year") or "").strip()

    if not is_valid_education_level(new_level):
        return jsonify({"error": "Invalid education level."}), 400
    if not new_class:
        return jsonify({"error": "Please enter the updated class or academic year."}), 400

    new_group = assign_learning_group(new_level)

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT learning_group, current_class_or_year FROM student_profiles WHERE user_id = ?",
            (student_user_id,),
        ).fetchone()
        if not existing:
            return jsonify({"error": "Student profile not found (onboarding incomplete)."}), 404

        conn.execute(
            """
            UPDATE student_profiles
            SET education_level = ?, learning_group = ?, current_class_or_year = ?, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ?
            """,
            (new_level, new_group, new_class, student_user_id),
        )
        conn.execute(
            """
            INSERT INTO student_group_history (
                user_id, previous_group, new_group, previous_class_or_year, new_class_or_year
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                student_user_id,
                existing["learning_group"],
                new_group,
                existing["current_class_or_year"],
                new_class,
            ),
        )
        _log_admin_action(
            conn,
            g.current_user["id"],
            "update_student_group",
            "user",
            student_user_id,
            f"{existing['learning_group']} -> {new_group} ({new_class})",
        )
        conn.commit()

    return jsonify({"message": f"Student moved to {new_group} ({new_class})."}), 200


@admin_bp.route("/students/<int:student_user_id>/points", methods=["POST"])
@admin_required
def admin_adjust_points(student_user_id: int):
    """Award or adjust verified points for a student with a required reason."""
    data = request.get_json(silent=True) or {}
    reason = (data.get("reason") or "").strip()
    try:
        points = int(data.get("points", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Points must be a valid integer."}), 400

    if points == 0 or points < -500 or points > 500:
        return jsonify({"error": "Points adjustment must be between -500 and +500 (non-zero)."}), 400
    if len(reason) < 5:
        return jsonify({"error": "Please provide a clear reason (at least 5 characters)."}), 400

    with get_db_connection() as conn:
        profile = conn.execute(
            "SELECT total_points FROM student_profiles WHERE user_id = ?",
            (student_user_id,),
        ).fetchone()
        if not profile:
            return jsonify({"error": "Student profile not found."}), 404

        if profile["total_points"] + points < 0:
            points = -profile["total_points"]

        award_points(
            conn,
            user_id=student_user_id,
            activity_type="admin_adjustment",
            title=f"Admin Review: {reason[:80]}",
            points=points,
            notes=reason,
        )
        sync_milestone_achievements(conn, student_user_id)
        _log_admin_action(
            conn,
            g.current_user["id"],
            "adjust_points",
            "user",
            student_user_id,
            f"{points:+d} pts: {reason}",
        )
        conn.commit()

    return jsonify({"message": f"Updated points ({points:+d}) for student."}), 200


@admin_bp.route("/report-cards", methods=["GET"])
@admin_required
def admin_list_report_cards():
    """List submitted report cards across all students for verification."""
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT rc.*, u.username, u.full_name AS student_name
            FROM report_cards rc
            JOIN users u ON u.id = rc.user_id
            ORDER BY CASE WHEN rc.status = 'pending' THEN 0 ELSE 1 END, rc.id DESC
            """
        ).fetchall()
    return jsonify({"report_cards": [dict(r) for r in rows]}), 200


@admin_bp.route("/report-cards/<int:rc_id>/file", methods=["GET"])
@admin_required
def admin_download_report_card_file(rc_id: int):
    """Safely serve an uploaded report card document only to an authorized admin."""
    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT stored_filename, original_filename FROM report_cards WHERE id = ?",
            (rc_id,),
        ).fetchone()
    if not row or not row["stored_filename"]:
        return jsonify({"error": "No uploaded document attached to this submission."}), 404

    safe_name = os.path.basename(row["stored_filename"])
    full_path = os.path.join(REPORT_CARD_DIR, safe_name)
    if not os.path.isfile(full_path):
        return jsonify({"error": "Uploaded file not found on server."}), 404

    return send_from_directory(
        REPORT_CARD_DIR,
        safe_name,
        as_attachment=True,
        download_name=row["original_filename"] or safe_name,
    )


@admin_bp.route("/report-cards/<int:rc_id>/review", methods=["POST"])
@admin_required
def admin_review_report_card(rc_id: int):
    """Approve/verify or reject a report card submission and award bonus points when verified."""
    data = request.get_json(silent=True) or {}
    decision = (data.get("status") or "").strip().lower()
    reviewer_notes = (data.get("reviewer_notes") or "").strip()

    if decision not in ("verified", "rejected"):
        return jsonify({"error": "Status must be 'verified' or 'rejected'."}), 400

    try:
        awarded_points = int(data.get("awarded_points", 25 if decision == "verified" else 0))
    except (TypeError, ValueError):
        awarded_points = 0
    if decision == "rejected":
        awarded_points = 0
    elif awarded_points < 0 or awarded_points > 200:
        return jsonify({"error": "Awarded points must be between 0 and 200."}), 400

    with get_db_connection() as conn:
        rc = conn.execute("SELECT * FROM report_cards WHERE id = ?", (rc_id,)).fetchone()
        if not rc:
            return jsonify({"error": "Report card submission not found."}), 404
        if rc["status"] != "pending":
            return jsonify({"error": "This report card has already been reviewed."}), 409

        conn.execute(
            """
            UPDATE report_cards
            SET status = ?, awarded_points = ?, reviewer_notes = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (decision, awarded_points, reviewer_notes[:300], rc_id),
        )

        if decision == "verified" and awarded_points > 0:
            award_points(
                conn,
                user_id=rc["user_id"],
                activity_type="report_card_verified",
                title=f"Verified Report Card: {rc['exam_title']}",
                points=awarded_points,
                notes=reviewer_notes or rc["score_summary"],
            )
            sync_milestone_achievements(conn, rc["user_id"])

        _log_admin_action(
            conn,
            g.current_user["id"],
            f"report_card_{decision}",
            "report_card",
            rc_id,
            f"Awarded {awarded_points} pts. {reviewer_notes}",
        )
        conn.commit()

    return jsonify({"message": f"Report card marked as {decision}."}), 200


@admin_bp.route("/materials", methods=["GET"])
@admin_required
def admin_list_materials():
    with get_db_connection() as conn:
        rows = conn.execute("SELECT * FROM study_materials ORDER BY id DESC").fetchall()
    return jsonify({"materials": [dict(r) for r in rows]}), 200


@admin_bp.route("/materials", methods=["POST"])
@admin_required
def admin_create_material():
    """Create a new study material entry."""
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    material_type = (data.get("material_type") or "notes").strip()
    education_level = (data.get("education_level") or "").strip()
    class_label = (data.get("class_label") or "").strip()
    subject = (data.get("subject") or "").strip()
    chapter = (data.get("chapter") or "").strip()
    language = (data.get("language") or "English").strip()
    summary = (data.get("summary") or "").strip()
    content_body = (data.get("content_body") or "").strip()
    source_note = (data.get("source_note") or "Admin Curated Resource").strip()

    if len(title) < 3 or not is_valid_education_level(education_level) or not subject or len(content_body) < 10:
        return jsonify(
            {"error": "Please provide valid title, education level, subject, and study content."}
        ), 400

    slug = f"{_slugify(title)}_{os.urandom(3).hex()}"
    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO study_materials (
                slug, title, material_type, education_level, class_label,
                subject, chapter, language, summary, content_body, source_note
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                slug,
                title,
                material_type,
                education_level,
                class_label or assign_learning_group(education_level),
                subject,
                chapter or "General",
                language,
                summary or title,
                content_body,
                source_note,
            ),
        )
        _log_admin_action(
            conn, g.current_user["id"], "create_material", "study_material", cursor.lastrowid, title
        )
        conn.commit()
        row = conn.execute("SELECT * FROM study_materials WHERE id = ?", (cursor.lastrowid,)).fetchone()

    return jsonify({"message": "Study material published.", "material": dict(row)}), 201


@admin_bp.route("/materials/<int:material_id>", methods=["DELETE"])
@admin_required
def admin_delete_material(material_id: int):
    with get_db_connection() as conn:
        cursor = conn.execute("DELETE FROM study_materials WHERE id = ?", (material_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "Study material not found."}), 404
        _log_admin_action(conn, g.current_user["id"], "delete_material", "study_material", material_id)
        conn.commit()
    return jsonify({"message": "Study material deleted."}), 200


@admin_bp.route("/quizzes", methods=["GET"])
@admin_required
def admin_list_quizzes():
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT q.*, (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count
            FROM quizzes q
            ORDER BY q.id DESC
            """
        ).fetchall()
    return jsonify({"quizzes": [dict(r) for r in rows]}), 200


@admin_bp.route("/quizzes", methods=["POST"])
@admin_required
def admin_create_quiz():
    """Create a chapter-wise quiz with validated multiple-choice questions."""
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    education_level = (data.get("education_level") or "").strip()
    class_label = (data.get("class_label") or "").strip()
    subject = (data.get("subject") or "").strip()
    chapter = (data.get("chapter") or "").strip()
    description = (data.get("description") or "").strip()
    questions = data.get("questions") or []

    if len(title) < 3 or not is_valid_education_level(education_level) or not subject:
        return jsonify({"error": "Please provide title, valid education level, and subject."}), 400
    if not isinstance(questions, list) or len(questions) == 0:
        return jsonify({"error": "Please include at least one quiz question."}), 400

    cleaned_questions = []
    for idx, q in enumerate(questions, start=1):
        q_text = (q.get("question_text") or "").strip()
        options = [str(opt).strip() for opt in (q.get("options") or []) if str(opt).strip()]
        try:
            correct_idx = int(q.get("correct_option", 0))
        except (TypeError, ValueError):
            correct_idx = -1
        explanation = (q.get("explanation") or "").strip()

        if len(q_text) < 5 or len(options) < 2 or correct_idx < 0 or correct_idx >= len(options):
            return jsonify(
                {"error": f"Question {idx} must have text, at least 2 options, and a valid correct option."}
            ), 400
        cleaned_questions.append((q_text, options, correct_idx, explanation))

    slug = f"quiz_{_slugify(title)}_{os.urandom(3).hex()}"
    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO quizzes (
                slug, title, education_level, class_label, subject, chapter, description, pass_percentage
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 60)
            """,
            (
                slug,
                title,
                education_level,
                class_label or assign_learning_group(education_level),
                subject,
                chapter or "General",
                description or title,
            ),
        )
        quiz_id = cursor.lastrowid
        for q_text, options, correct_idx, explanation in cleaned_questions:
            conn.execute(
                """
                INSERT INTO quiz_questions (
                    quiz_id, question_text, options_json, correct_option, explanation
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (quiz_id, q_text, json.dumps(options), correct_idx, explanation),
            )
        _log_admin_action(conn, g.current_user["id"], "create_quiz", "quiz", quiz_id, title)
        conn.commit()

    return jsonify({"message": "Chapter quiz created successfully.", "quiz_id": quiz_id}), 201


@admin_bp.route("/quizzes/<int:quiz_id>", methods=["DELETE"])
@admin_required
def admin_delete_quiz(quiz_id: int):
    with get_db_connection() as conn:
        cursor = conn.execute("DELETE FROM quizzes WHERE id = ?", (quiz_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "Quiz not found."}), 404
        _log_admin_action(conn, g.current_user["id"], "delete_quiz", "quiz", quiz_id)
        conn.commit()
    return jsonify({"message": "Quiz deleted."}), 200


@admin_bp.route("/challenges", methods=["GET"])
@admin_required
def admin_list_challenges():
    with get_db_connection() as conn:
        rows = conn.execute("SELECT * FROM platform_challenges ORDER BY id DESC").fetchall()
    return jsonify({"challenges": [dict(r) for r in rows]}), 200


@admin_bp.route("/challenges", methods=["POST"])
@admin_required
def admin_create_challenge():
    """Create a platform daily task or weekly/creative challenge."""
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()
    challenge_type = (data.get("challenge_type") or "daily").strip().lower()
    if challenge_type not in ("daily", "weekly", "creative"):
        challenge_type = "daily"
    try:
        points = int(data.get("points", 15))
    except (TypeError, ValueError):
        points = 15
    points = max(5, min(100, points))

    if len(title) < 4 or len(description) < 10:
        return jsonify({"error": "Please enter a challenge title and clear instructions."}), 400

    slug = f"ch_{_slugify(title)}_{os.urandom(3).hex()}"
    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO platform_challenges (slug, title, description, points, challenge_type)
            VALUES (?, ?, ?, ?, ?)
            """,
            (slug, title, description, points, challenge_type),
        )
        _log_admin_action(
            conn, g.current_user["id"], "create_challenge", "challenge", cursor.lastrowid, title
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM platform_challenges WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
    return jsonify({"message": "Platform task/challenge created.", "challenge": dict(row)}), 201


@admin_bp.route("/challenges/<int:challenge_id>", methods=["DELETE"])
@admin_required
def admin_delete_challenge(challenge_id: int):
    with get_db_connection() as conn:
        cursor = conn.execute("DELETE FROM platform_challenges WHERE id = ?", (challenge_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "Challenge not found."}), 404
        _log_admin_action(conn, g.current_user["id"], "delete_challenge", "challenge", challenge_id)
        conn.commit()
    return jsonify({"message": "Challenge deleted."}), 200


@admin_bp.route("/moderation", methods=["GET"])
@admin_required
def admin_moderation_queue():
    """Return user challenge submissions and Help Centre support tickets for moderation/support."""
    with get_db_connection() as conn:
        submissions = [
            dict(r)
            for r in conn.execute(
                """
                SELECT cs.id, u.username, pc.title AS challenge_title,
                       cs.submission_text, cs.points_awarded, cs.submitted_at
                FROM challenge_submissions cs
                JOIN users u ON u.id = cs.user_id
                JOIN platform_challenges pc ON pc.id = cs.challenge_id
                ORDER BY cs.id DESC
                LIMIT 30
                """
            ).fetchall()
        ]
        tickets = [
            dict(r)
            for r in conn.execute(
                """
                SELECT st.*, u.username
                FROM support_tickets st
                JOIN users u ON u.id = st.user_id
                ORDER BY CASE WHEN st.status = 'open' THEN 0 ELSE 1 END, st.id DESC
                """
            ).fetchall()
        ]

    return jsonify({"submissions": submissions, "tickets": tickets}), 200


@admin_bp.route("/moderation/submissions/<int:sub_id>", methods=["DELETE"])
@admin_required
def admin_remove_submission(sub_id: int):
    """Moderate/remove an inappropriate or spam challenge submission."""
    with get_db_connection() as conn:
        cursor = conn.execute("DELETE FROM challenge_submissions WHERE id = ?", (sub_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "Submission not found."}), 404
        _log_admin_action(
            conn, g.current_user["id"], "moderate_remove_submission", "challenge_submission", sub_id
        )
        conn.commit()
    return jsonify({"message": "Submission removed by moderator."}), 200


@admin_bp.route("/support-tickets/<int:ticket_id>/reply", methods=["POST"])
@admin_required
def admin_reply_ticket(ticket_id: int):
    """Reply to and optionally resolve a student Help Centre support ticket."""
    data = request.get_json(silent=True) or {}
    reply = (data.get("admin_reply") or "").strip()
    status = (data.get("status") or "resolved").strip().lower()
    if status not in ("open", "in_progress", "resolved"):
        status = "resolved"
    if len(reply) < 5:
        return jsonify({"error": "Please enter a reply (at least 5 characters)."}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            UPDATE support_tickets
            SET admin_reply = ?, status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (reply[:1000], status, ticket_id),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Support ticket not found."}), 404
        _log_admin_action(
            conn, g.current_user["id"], "reply_support_ticket", "support_ticket", ticket_id, status
        )
        conn.commit()

    return jsonify({"message": f"Support ticket updated ({status})."}), 200
