"""Phase 7 routes: Educational Games, Explore Your Interests, Vacation Learning, and Help Centre."""

from datetime import date

from flask import Blueprint, g, jsonify, request

from database import get_db_connection
from models.student_model import get_profile_by_user_id
from services.auth_service import token_required
from services.phase7_data import (
    EDUCATIONAL_GAMES,
    EXPLORE_INTERESTS,
    HELP_CENTRE_DATA,
    VACATION_MODULES,
)
from services.rewards_service import award_points, sync_milestone_achievements

enrichment_bp = Blueprint("enrichment", __name__, url_prefix="/api/enrichment")

DAILY_GAME_POINTS_CAP = 3
GAME_MAP = {g_item["id"]: g_item for g_item in EDUCATIONAL_GAMES}
INTEREST_MAP = {item["id"]: item for item in EXPLORE_INTERESTS}
VACATION_MAP = {item["id"]: item for item in VACATION_MODULES}


def _sanitized_games_catalog() -> list:
    """Return games catalog without leaking quiz answers to the client before play."""
    sanitized = []
    for item in EDUCATIONAL_GAMES:
        copy = {
            "id": item["id"],
            "title": item["title"],
            "category": item["category"],
            "time_limit_seconds": item["time_limit_seconds"],
            "description": item["description"],
            "age_note": item["age_note"],
        }
        if "questions" in item:
            copy["questions"] = [
                {"q": q["q"], "options": q["options"]} for q in item["questions"]
            ]
        sanitized.append(copy)
    return sanitized


@enrichment_bp.route("/games", methods=["GET"])
@token_required
def get_games_overview():
    """Return educational games, daily healthy-balance counters, and recent game sessions."""
    user_id = g.current_user["id"]
    today_iso = date.today().isoformat()

    with get_db_connection() as conn:
        recent_rows = conn.execute(
            """
            SELECT id, game_id, game_title, score, max_score, duration_seconds, points_awarded, played_at
            FROM game_sessions
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT 12
            """,
            (user_id,),
        ).fetchall()

        today_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM game_sessions WHERE user_id = ? AND played_date = ?",
            (user_id, today_iso),
        ).fetchone()["cnt"]

        today_points_sessions = conn.execute(
            "SELECT COUNT(*) AS cnt FROM game_sessions WHERE user_id = ? AND played_date = ? AND points_awarded > 0",
            (user_id, today_iso),
        ).fetchone()["cnt"]

    return jsonify(
        {
            "games": _sanitized_games_catalog(),
            "recent_sessions": [dict(r) for r in recent_rows],
            "balance": {
                "played_today": today_count,
                "rewarded_today": today_points_sessions,
                "daily_reward_cap": DAILY_GAME_POINTS_CAP,
                "reminder": (
                    "Great balance! Educational games refresh your mind—take a study break after 2–3 quick rounds."
                    if today_count < DAILY_GAME_POINTS_CAP
                    else "You reached today's 3 rewarded brain-game rounds! Keep practicing for fun, or return to your study plan for a healthy balance."
                ),
            },
        }
    ), 200


@enrichment_bp.route("/games/<string:game_id>/submit", methods=["POST"])
@token_required
def submit_game_session(game_id: str):
    """Validate educational game completion on the server and award balanced verified points."""
    game = GAME_MAP.get(game_id)
    if not game:
        return jsonify({"error": "Educational game not found."}), 404

    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}

    try:
        duration_seconds = max(0, min(game["time_limit_seconds"] + 5, int(data.get("duration_seconds", 0))))
    except (TypeError, ValueError):
        duration_seconds = 0

    review = []
    if "questions" in game:
        answers = data.get("answers")
        questions = game["questions"]
        if not isinstance(answers, list) or len(answers) != len(questions):
            return jsonify({"error": "Please answer all questions in this game round."}), 400

        score = 0
        for idx, q in enumerate(questions):
            try:
                selected = int(answers[idx])
            except (TypeError, ValueError):
                selected = -1
            is_correct = selected == q["answer"]
            if is_correct:
                score += 1
            review.append(
                {
                    "question": q["q"],
                    "selected": selected,
                    "correct": q["answer"],
                    "correct_text": q["options"][q["answer"]],
                    "is_correct": is_correct,
                }
            )
        max_score = len(questions)
    else:
        # Memory Challenge (6 pairs) or Number Puzzle (8 tiles)
        try:
            score = int(data.get("score", 0))
            max_score = int(data.get("max_score", 6))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid game score payload."}), 400
        expected_max = 6 if game_id == "memory_challenge" else 8
        if max_score != expected_max or score < 0 or score > expected_max:
            return jsonify({"error": "Invalid game completion metrics."}), 400

    today_iso = date.today().isoformat()
    passed = score >= max(1, (max_score * 60 + 99) // 100)  # >= 60%

    with get_db_connection() as conn:
        rewarded_today = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM game_sessions
            WHERE user_id = ? AND played_date = ? AND points_awarded > 0
            """,
            (user_id, today_iso),
        ).fetchone()["cnt"]

        already_rewarded_this_game = conn.execute(
            """
            SELECT id
            FROM game_sessions
            WHERE user_id = ? AND game_id = ? AND played_date = ? AND points_awarded > 0
            LIMIT 1
            """,
            (user_id, game_id, today_iso),
        ).fetchone()

        points_awarded = 0
        if passed and not already_rewarded_this_game and rewarded_today < DAILY_GAME_POINTS_CAP:
            points_awarded = 10

        conn.execute(
            """
            INSERT INTO game_sessions (
                user_id, game_id, game_title, score, max_score, duration_seconds, points_awarded, played_date
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                game_id,
                game["title"],
                score,
                max_score,
                duration_seconds,
                points_awarded,
                today_iso,
            ),
        )

        if points_awarded > 0:
            award_points(
                conn,
                user_id=user_id,
                activity_type="educational_game",
                title=f"Completed {game['title']}",
                points=points_awarded,
                notes=f"Score: {score}/{max_score} in {duration_seconds}s",
            )

        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

    if points_awarded > 0:
        msg = f"Well played! Score {score}/{max_score}. +{points_awarded} verified points awarded."
    elif not passed:
        msg = f"Round finished with {score}/{max_score}. Score at least 60% to earn points!"
    elif already_rewarded_this_game:
        msg = f"Great practice ({score}/{max_score})! You already earned today's bonus for this game."
    else:
        msg = f"Great score ({score}/{max_score})! Daily rewarded game cap ({DAILY_GAME_POINTS_CAP}/day) reached for healthy balance."

    return jsonify(
        {
            "message": msg,
            "score": score,
            "max_score": max_score,
            "passed": passed,
            "points_awarded": points_awarded,
            "review": review,
            "newly_unlocked": newly_unlocked,
        }
    ), 201


@enrichment_bp.route("/interests", methods=["GET"])
@token_required
def get_interests_catalog():
    """Return Explore Your Interests catalog with the student's completed creative activities."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        rows = conn.execute(
            "SELECT interest_id, reflection_text, points_awarded, completed_at FROM interest_activities WHERE user_id = ?",
            (user_id,),
        ).fetchall()

    completed_map = {r["interest_id"]: dict(r) for r in rows}
    interests = []
    for item in EXPLORE_INTERESTS:
        done = completed_map.get(item["id"])
        interests.append(
            {
                **item,
                "completed": done is not None,
                "reflection_text": done["reflection_text"] if done else "",
                "completed_at": done["completed_at"] if done else None,
            }
        )

    return jsonify(
        {
            "interests": interests,
            "completed_count": len(completed_map),
        }
    ), 200


@enrichment_bp.route("/interests/<string:interest_id>/complete", methods=["POST"])
@token_required
def complete_interest_activity(interest_id: str):
    """Submit a creative/hobby practice reflection (+15 points once per interest)."""
    interest = INTEREST_MAP.get(interest_id)
    if not interest:
        return jsonify({"error": "Interest topic not found."}), 404

    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    reflection = (data.get("reflection_text") or "").strip()

    if len(reflection) < 15:
        return jsonify(
            {
                "error": "Please write at least 15 characters describing your practice activity."
            }
        ), 400

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM interest_activities WHERE user_id = ? AND interest_id = ?",
            (user_id, interest_id),
        ).fetchone()
        if existing:
            return jsonify(
                {"error": "You have already completed the starter challenge for this interest."}
            ), 409

        points = 15
        conn.execute(
            """
            INSERT INTO interest_activities (user_id, interest_id, reflection_text, points_awarded)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, interest_id, reflection[:500], points),
        )
        award_points(
            conn,
            user_id=user_id,
            activity_type="creative_interest",
            title=f"Explored Interest: {interest['title']}",
            points=points,
            notes=reflection[:200],
        )
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

    return jsonify(
        {
            "message": f"Awesome! Completed {interest['title']} activity (+{points} creative points).",
            "newly_unlocked": newly_unlocked,
        }
    ), 201


@enrichment_bp.route("/vacation", methods=["GET"])
@token_required
def get_vacation_learning():
    """Return Vacation Learning Group modules for Grade 12 graduates awaiting college admission."""
    user_id = g.current_user["id"]
    profile = get_profile_by_user_id(user_id) or {}

    with get_db_connection() as conn:
        rows = conn.execute(
            "SELECT module_id, reflection_text, points_awarded, completed_at FROM vacation_progress WHERE user_id = ?",
            (user_id,),
        ).fetchall()

    done_map = {r["module_id"]: dict(r) for r in rows}
    modules = []
    for mod in VACATION_MODULES:
        done = done_map.get(mod["id"])
        modules.append(
            {
                **mod,
                "completed": done is not None,
                "reflection_text": done["reflection_text"] if done else "",
                "completed_at": done["completed_at"] if done else None,
            }
        )

    return jsonify(
        {
            "is_primary_group": profile.get("education_level") == "completed_grade_12",
            "learning_group": profile.get("learning_group"),
            "modules": modules,
            "completed_count": len(done_map),
            "total_count": len(VACATION_MODULES),
        }
    ), 200


@enrichment_bp.route("/vacation/<string:module_id>/complete", methods=["POST"])
@token_required
def complete_vacation_module(module_id: str):
    """Complete a Vacation Learning sprint with a genuine takeaway and award verified points."""
    module = VACATION_MAP.get(module_id)
    if not module:
        return jsonify({"error": "Vacation module not found."}), 404

    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    reflection = (data.get("reflection_text") or "").strip()

    if len(reflection) < 15:
        return jsonify(
            {"error": "Please write at least 15 characters summarizing what you practiced."}
        ), 400

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM vacation_progress WHERE user_id = ? AND module_id = ?",
            (user_id, module_id),
        ).fetchone()
        if existing:
            return jsonify({"error": "You have already completed this vacation sprint."}), 409

        points = module["points"]
        conn.execute(
            """
            INSERT INTO vacation_progress (user_id, module_id, reflection_text, points_awarded)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, module_id, reflection[:500], points),
        )
        award_points(
            conn,
            user_id=user_id,
            activity_type="vacation_learning",
            title=f"Vacation Sprint: {module['title']}",
            points=points,
            notes=reflection[:200],
        )
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

    return jsonify(
        {
            "message": f"Vacation sprint completed! +{points} verified points awarded.",
            "newly_unlocked": newly_unlocked,
        }
    ), 201


@enrichment_bp.route("/help-centre", methods=["GET"])
@token_required
def get_help_centre():
    """Return FAQs, website usage guide, support categories, and the student's support tickets."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, category, subject, message, status, admin_reply, created_at, updated_at
            FROM support_tickets
            WHERE user_id = ?
            ORDER BY id DESC
            """,
            (user_id,),
        ).fetchall()

    return jsonify(
        {
            **HELP_CENTRE_DATA,
            "tickets": [dict(r) for r in rows],
        }
    ), 200


@enrichment_bp.route("/help-centre/tickets", methods=["POST"])
@token_required
def create_support_ticket():
    """Submit a Help Centre support request persisted to SQLite."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    category = (data.get("category") or "technical").strip()
    subject = (data.get("subject") or "").strip()
    message = (data.get("message") or "").strip()

    valid_categories = {c["id"] for c in HELP_CENTRE_DATA["support_categories"]}
    if category not in valid_categories:
        category = "technical"

    if len(subject) < 4:
        return jsonify({"error": "Please enter a clear subject (at least 4 characters)."}), 400
    if len(message) < 12:
        return jsonify({"error": "Please describe your question or issue (at least 12 characters)."}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO support_tickets (user_id, category, subject, message, status)
            VALUES (?, ?, ?, ?, 'open')
            """,
            (user_id, category, subject[:140], message[:1500]),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM support_tickets WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()

    return jsonify(
        {
            "message": "Your support request has been submitted to the Help Centre.",
            "ticket": dict(row),
        }
    ), 201
