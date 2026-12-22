"""Organized Study Materials Library routes."""

from flask import Blueprint, g, jsonify, request

from database import get_db_connection
from services.auth_service import token_required

materials_bp = Blueprint("materials", __name__, url_prefix="/api/materials")


@materials_bp.route("", methods=["GET"])
@token_required
def list_study_materials():
    """Return study materials filtered by education level, subject, type, language, and search."""
    user_id = g.current_user["id"]
    level = (request.args.get("education_level") or "").strip()
    subject = (request.args.get("subject") or "").strip()
    material_type = (request.args.get("material_type") or "").strip()
    language = (request.args.get("language") or "").strip()
    search_q = (request.args.get("q") or "").strip()

    query = """
        SELECT m.id, m.slug, m.title, m.material_type, m.education_level,
               m.class_label, m.subject, m.chapter, m.language,
               m.summary, m.content_body, m.source_note,
               COALESCE(mb.completed, 0) AS studied
        FROM study_materials m
        LEFT JOIN material_bookmarks mb
          ON mb.material_id = m.id AND mb.user_id = ?
        WHERE 1=1
    """
    params = [user_id]

    if level and level != "all":
        query += " AND m.education_level = ?"
        params.append(level)
    if subject and subject != "all":
        query += " AND LOWER(m.subject) = LOWER(?)"
        params.append(subject)
    if material_type and material_type != "all":
        query += " AND m.material_type = ?"
        params.append(material_type)
    if language and language != "all":
        query += " AND LOWER(m.language) = LOWER(?)"
        params.append(language)
    if search_q:
        like = f"%{search_q}%"
        query += " AND (m.title LIKE ? OR m.chapter LIKE ? OR m.subject LIKE ? OR m.summary LIKE ?)"
        params.extend([like, like, like, like])

    query += " ORDER BY m.id ASC"

    with get_db_connection() as conn:
        rows = conn.execute(query, tuple(params)).fetchall()
        subjects_rows = conn.execute(
            "SELECT DISTINCT subject FROM study_materials ORDER BY subject ASC"
        ).fetchall()
        lang_rows = conn.execute(
            "SELECT DISTINCT language FROM study_materials ORDER BY language ASC"
        ).fetchall()

    materials = [
        {
            "id": r["id"],
            "slug": r["slug"],
            "title": r["title"],
            "material_type": r["material_type"],
            "education_level": r["education_level"],
            "class_label": r["class_label"],
            "subject": r["subject"],
            "chapter": r["chapter"],
            "language": r["language"],
            "summary": r["summary"],
            "content_body": r["content_body"],
            "source_note": r["source_note"],
            "studied": bool(r["studied"]),
        }
        for r in rows
    ]

    return jsonify(
        {
            "materials": materials,
            "filters": {
                "subjects": [r["subject"] for r in subjects_rows],
                "languages": [r["language"] for r in lang_rows],
            },
        }
    ), 200


@materials_bp.route("/<int:material_id>/toggle-studied", methods=["POST"])
@token_required
def toggle_material_studied(material_id: int):
    """Mark or unmark a study material as studied/bookmarked for the current student."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        material = conn.execute(
            "SELECT id FROM study_materials WHERE id = ?", (material_id,)
        ).fetchone()
        if not material:
            return jsonify({"error": "Study material not found."}), 404

        existing = conn.execute(
            "SELECT completed FROM material_bookmarks WHERE user_id = ? AND material_id = ?",
            (user_id, material_id),
        ).fetchone()
        if existing:
            new_state = 0 if existing["completed"] else 1
            conn.execute(
                """
                UPDATE material_bookmarks
                SET completed = ?, updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ? AND material_id = ?
                """,
                (new_state, user_id, material_id),
            )
        else:
            new_state = 1
            conn.execute(
                """
                INSERT INTO material_bookmarks (user_id, material_id, completed)
                VALUES (?, ?, 1)
                """,
                (user_id, material_id),
            )
        conn.commit()

    return jsonify({"material_id": material_id, "studied": bool(new_state)}), 200
