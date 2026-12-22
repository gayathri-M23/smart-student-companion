"""Private AI Study Assistant routes (strictly scoped per student)."""

from flask import Blueprint, g, jsonify, request

from database import get_db_connection
from models.student_model import get_profile_by_user_id
from services.ai_service import (
    STUDY_MODES,
    AIConfigurationError,
    AIProviderError,
    generate_ai_reply,
    get_ai_configuration,
)
from services.auth_service import token_required

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/status", methods=["GET"])
@token_required
def ai_status():
    """Report server-side AI API configuration status without exposing any secret keys."""
    config = get_ai_configuration()
    modes = [
        {"key": key, "label": info["label"]}
        for key, info in STUDY_MODES.items()
    ]
    return jsonify({**config, "modes": modes}), 200


@ai_bp.route("/sessions", methods=["GET"])
@token_required
def list_sessions():
    """List private AI study chat sessions belonging only to the authenticated student."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, title, class_level, subject, lesson, language, created_at, updated_at
            FROM ai_sessions
            WHERE user_id = ?
            ORDER BY updated_at DESC, id DESC
            """,
            (user_id,),
        ).fetchall()
    return jsonify({"sessions": [dict(r) for r in rows]}), 200


@ai_bp.route("/sessions", methods=["POST"])
@token_required
def create_session():
    """Create a new private AI study chat session."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id) or {}
    data = request.get_json(silent=True) or {}

    class_level = (
        data.get("class_level") or profile.get("current_class_or_year") or ""
    ).strip()
    subject = (data.get("subject") or "General Studies").strip()
    lesson = (data.get("lesson") or "").strip()
    language = (
        data.get("language") or profile.get("preferred_language") or "English"
    ).strip()
    title = (data.get("title") or "").strip()
    if not title:
        title = f"{subject}{f' — {lesson}' if lesson else ''}"[:80]

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO ai_sessions (user_id, title, class_level, subject, lesson, language)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user_id, title, class_level, subject, lesson, language),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM ai_sessions WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()

    return jsonify({"session": dict(row)}), 201


@ai_bp.route("/sessions/<int:session_id>", methods=["GET"])
@token_required
def get_session(session_id: int):
    """Fetch a single private AI session and its messages (enforces ownership)."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        session = conn.execute(
            """
            SELECT id, title, class_level, subject, lesson, language, created_at, updated_at
            FROM ai_sessions
            WHERE id = ? AND user_id = ?
            """,
            (session_id, user_id),
        ).fetchone()
        if not session:
            return jsonify({"error": "Study chat session not found."}), 404

        messages = conn.execute(
            """
            SELECT id, role, mode, content, provider, model, created_at
            FROM ai_messages
            WHERE session_id = ? AND user_id = ?
            ORDER BY id ASC
            """,
            (session_id, user_id),
        ).fetchall()

    return jsonify(
        {
            "session": dict(session),
            "messages": [dict(m) for m in messages],
        }
    ), 200


@ai_bp.route("/sessions/<int:session_id>", methods=["DELETE"])
@token_required
def delete_session(session_id: int):
    """Delete a private AI session owned by the current student."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM ai_sessions WHERE id = ? AND user_id = ?",
            (session_id, user_id),
        )
        conn.commit()
    if cursor.rowcount == 0:
        return jsonify({"error": "Study chat session not found."}), 404
    return jsonify({"message": "Private chat session deleted."}), 200


@ai_bp.route("/chat", methods=["POST"])
@token_required
def chat_with_ai():
    """Send a question to the configured server-side AI provider and save private chat history."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id)
    if not profile:
        return jsonify({"error": "Please complete onboarding first."}), 404

    data = request.get_json(silent=True) or {}
    user_message = (data.get("message") or "").strip()
    if not user_message:
        return jsonify({"error": "Please enter a question or prompt."}), 400
    if len(user_message) > 4000:
        return jsonify({"error": "Message is too long (maximum 4000 characters)."}), 400

    config = get_ai_configuration()
    if not config["configured"]:
        return jsonify(
            {
                "error": config["message"],
                "code": "AI_NOT_CONFIGURED",
            }
        ), 503

    session_id = data.get("session_id")
    mode = (data.get("mode") or "ask").strip()
    if mode not in STUDY_MODES:
        mode = "ask"

    class_level = (
        data.get("class_level") or profile.get("current_class_or_year") or ""
    ).strip()
    subject = (data.get("subject") or "General Studies").strip()
    lesson = (data.get("lesson") or "").strip()
    language = (
        data.get("language") or profile.get("preferred_language") or "English"
    ).strip()

    with get_db_connection() as conn:
        if session_id:
            session_row = conn.execute(
                "SELECT * FROM ai_sessions WHERE id = ? AND user_id = ?",
                (session_id, user_id),
            ).fetchone()
            if not session_row:
                return jsonify({"error": "Study chat session not found."}), 404
            history_rows = conn.execute(
                """
                SELECT role, content
                FROM ai_messages
                WHERE session_id = ? AND user_id = ?
                ORDER BY id ASC
                """,
                (session_id, user_id),
            ).fetchall()
            history = [dict(r) for r in history_rows]
        else:
            title_base = subject if subject != "General Studies" else user_message[:40]
            session_title = (
                f"{title_base}{f' — {lesson}' if lesson else ''}"
                if subject != "General Studies"
                else user_message[:55]
            )
            cursor = conn.execute(
                """
                INSERT INTO ai_sessions (user_id, title, class_level, subject, lesson, language)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (user_id, session_title[:80], class_level, subject, lesson, language),
            )
            conn.commit()
            session_id = cursor.lastrowid
            history = []

    context = {
        "class_level": class_level,
        "subject": subject,
        "lesson": lesson,
        "language": language,
        "mode": mode,
    }

    try:
        ai_reply = generate_ai_reply(profile, context, history, user_message)
    except AIConfigurationError as exc:
        return jsonify({"error": str(exc), "code": "AI_NOT_CONFIGURED"}), 503
    except AIProviderError as exc:
        return jsonify({"error": str(exc), "code": "AI_PROVIDER_ERROR"}), 502

    with get_db_connection() as conn:
        user_cur = conn.execute(
            """
            INSERT INTO ai_messages (session_id, user_id, role, mode, content)
            VALUES (?, ?, 'user', ?, ?)
            """,
            (session_id, user_id, mode, user_message),
        )
        asst_cur = conn.execute(
            """
            INSERT INTO ai_messages (session_id, user_id, role, mode, content, provider, model)
            VALUES (?, ?, 'assistant', ?, ?, ?, ?)
            """,
            (
                session_id,
                user_id,
                mode,
                ai_reply["content"],
                ai_reply["provider"],
                ai_reply["model"],
            ),
        )
        conn.execute(
            """
            UPDATE ai_sessions
            SET class_level = ?, subject = ?, lesson = ?, language = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
            """,
            (class_level, subject, lesson, language, session_id, user_id),
        )
        conn.commit()

        session_row = conn.execute(
            "SELECT * FROM ai_sessions WHERE id = ?", (session_id,)
        ).fetchone()
        user_msg_row = conn.execute(
            "SELECT * FROM ai_messages WHERE id = ?", (user_cur.lastrowid,)
        ).fetchone()
        asst_msg_row = conn.execute(
            "SELECT * FROM ai_messages WHERE id = ?", (asst_cur.lastrowid,)
        ).fetchone()

    return jsonify(
        {
            "session": dict(session_row),
            "user_message": dict(user_msg_row),
            "assistant_message": dict(asst_msg_row),
        }
    ), 200
