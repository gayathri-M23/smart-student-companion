"""Daily study tasks, platform challenges, and validated chapter-wise tests routes."""

import json
from flask import Blueprint, g, jsonify, request

from database import get_db_connection
from services.auth_service import token_required
from services.rewards_service import award_points, sync_milestone_achievements

tasks_tests_bp = Blueprint("tasks_tests", __name__, url_prefix="/api/tasks-tests")

VALID_PRIORITIES = {"low", "medium", "high"}


@tasks_tests_bp.route("/tasks", methods=["GET"])
@token_required
def list_tasks():
    """Return the authenticated student's study tasks."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, title, subject, description, due_date, priority, status,
                   completion_note, points_awarded, completed_at, created_at
            FROM study_tasks
            WHERE user_id = ?
            ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END,
                     COALESCE(due_date, '9999-12-31') ASC,
                     id DESC
            """,
            (user_id,),
        ).fetchall()

    tasks = [dict(r) for r in rows]
    pending_count = sum(1 for t in tasks if t["status"] == "pending")
    completed_count = sum(1 for t in tasks if t["status"] == "completed")
    return jsonify(
        {
            "tasks": tasks,
            "summary": {
                "pending_count": pending_count,
                "completed_count": completed_count,
                "total_count": len(tasks),
            },
        }
    ), 200


@tasks_tests_bp.route("/tasks", methods=["POST"])
@token_required
def create_task():
    """Create a new personal study task with optional subject, due date, and priority."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    subject = (data.get("subject") or "").strip()
    description = (data.get("description") or "").strip()
    due_date = (data.get("due_date") or "").strip() or None
    priority = (data.get("priority") or "medium").strip().lower()

    if len(title) < 3:
        return jsonify({"error": "Task title must be at least 3 characters."}), 400
    if priority not in VALID_PRIORITIES:
        priority = "medium"

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO study_tasks (user_id, title, subject, description, due_date, priority)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user_id, title, subject, description, due_date, priority),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM study_tasks WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()

    return jsonify({"message": "Study task added.", "task": dict(row)}), 201


@tasks_tests_bp.route("/tasks/<int:task_id>/complete", methods=["POST"])
@token_required
def complete_task(task_id: int):
    """Complete a study task with a genuine completion note (+10 points awarded once per task)."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    completion_note = (data.get("completion_note") or "").strip()

    if len(completion_note) < 8:
        return jsonify(
            {
                "error": "Please enter a brief completion note (at least 8 characters) explaining what you finished."
            }
        ), 400

    with get_db_connection() as conn:
        task = conn.execute(
            "SELECT * FROM study_tasks WHERE id = ? AND user_id = ?",
            (task_id, user_id),
        ).fetchone()
        if not task:
            return jsonify({"error": "Study task not found."}), 404

        points_now = 0
        if task["points_awarded"] == 0:
            points_now = 10
            award_points(
                conn,
                user_id=user_id,
                activity_type="daily_task",
                title=f"Completed task: {task['title']}",
                points=points_now,
                notes=completion_note[:200],
            )

        conn.execute(
            """
            UPDATE study_tasks
            SET status = 'completed',
                completion_note = ?,
                points_awarded = CASE WHEN points_awarded = 0 THEN ? ELSE points_awarded END,
                completed_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
            """,
            (completion_note[:240], points_now, task_id, user_id),
        )
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()
        updated = conn.execute("SELECT * FROM study_tasks WHERE id = ?", (task_id,)).fetchone()

    msg = (
        f"Task marked completed! +{points_now} verified points awarded."
        if points_now > 0
        else "Task marked completed."
    )
    return jsonify(
        {"message": msg, "task": dict(updated), "newly_unlocked": newly_unlocked}
    ), 200


@tasks_tests_bp.route("/tasks/<int:task_id>/reopen", methods=["POST"])
@token_required
def reopen_task(task_id: int):
    """Reopen a completed task without duplicating future point awards."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            UPDATE study_tasks
            SET status = 'pending', completed_at = NULL
            WHERE id = ? AND user_id = ?
            """,
            (task_id, user_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"error": "Study task not found."}), 404
        updated = conn.execute("SELECT * FROM study_tasks WHERE id = ?", (task_id,)).fetchone()

    return jsonify({"message": "Task moved back to pending.", "task": dict(updated)}), 200


@tasks_tests_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@token_required
def delete_task(task_id: int):
    """Delete one of the student's study tasks."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM study_tasks WHERE id = ? AND user_id = ?",
            (task_id, user_id),
        )
        conn.commit()
    if cursor.rowcount == 0:
        return jsonify({"error": "Study task not found."}), 404
    return jsonify({"message": "Task deleted."}), 200


@tasks_tests_bp.route("/challenges", methods=["GET"])
@token_required
def list_challenges():
    """Return platform challenges along with the student's completion status."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT c.id, c.slug, c.title, c.description, c.points, c.challenge_type,
                   cs.submission_text, cs.points_awarded, cs.submitted_at
            FROM platform_challenges c
            LEFT JOIN challenge_submissions cs
              ON cs.challenge_id = c.id AND cs.user_id = ?
            ORDER BY c.id ASC
            """,
            (user_id,),
        ).fetchall()

    challenges = [
        {
            "id": r["id"],
            "slug": r["slug"],
            "title": r["title"],
            "description": r["description"],
            "points": r["points"],
            "challenge_type": r["challenge_type"],
            "completed": r["submitted_at"] is not None,
            "submission_text": r["submission_text"] or "",
            "submitted_at": r["submitted_at"],
        }
        for r in rows
    ]
    return jsonify({"challenges": challenges}), 200


@tasks_tests_bp.route("/challenges/<int:challenge_id>/submit", methods=["POST"])
@token_required
def submit_challenge(challenge_id: int):
    """Submit a genuine response for a platform challenge and award points once."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    submission_text = (data.get("submission_text") or "").strip()

    if len(submission_text) < 20:
        return jsonify(
            {
                "error": "Please write a thoughtful response (at least 20 characters) to complete this challenge."
            }
        ), 400

    with get_db_connection() as conn:
        challenge = conn.execute(
            "SELECT * FROM platform_challenges WHERE id = ?", (challenge_id,)
        ).fetchone()
        if not challenge:
            return jsonify({"error": "Platform challenge not found."}), 404

        existing = conn.execute(
            "SELECT id FROM challenge_submissions WHERE user_id = ? AND challenge_id = ?",
            (user_id, challenge_id),
        ).fetchone()
        if existing:
            return jsonify({"error": "You have already completed this challenge."}), 409

        conn.execute(
            """
            INSERT INTO challenge_submissions (user_id, challenge_id, submission_text, points_awarded)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, challenge_id, submission_text[:600], challenge["points"]),
        )
        award_points(
            conn,
            user_id=user_id,
            activity_type=f"challenge_{challenge['challenge_type']}",
            title=challenge["title"],
            points=challenge["points"],
            notes=submission_text[:200],
        )
        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

    return jsonify(
        {
            "message": f"Challenge completed! +{challenge['points']} verified points awarded.",
            "newly_unlocked": newly_unlocked,
        }
    ), 201


@tasks_tests_bp.route("/quizzes", methods=["GET"])
@token_required
def list_quizzes():
    """List chapter-wise tests with the student's best score and attempt history."""
    user_id = g.current_user["id"]
    level_filter = (request.args.get("education_level") or "").strip()
    subject_filter = (request.args.get("subject") or "").strip()

    query = """
        SELECT q.id, q.slug, q.title, q.education_level, q.class_label,
               q.subject, q.chapter, q.description, q.pass_percentage,
               (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count,
               (SELECT MAX(qa.percentage) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) AS best_percentage,
               (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) AS attempt_count,
               (SELECT MAX(qa.points_awarded) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) AS max_points_earned
        FROM quizzes q
        WHERE 1=1
    """
    params = [user_id, user_id, user_id]
    if level_filter and level_filter != "all":
        query += " AND q.education_level = ?"
        params.append(level_filter)
    if subject_filter and subject_filter != "all":
        query += " AND LOWER(q.subject) = LOWER(?)"
        params.append(subject_filter)
    query += " ORDER BY q.id ASC"

    with get_db_connection() as conn:
        rows = conn.execute(query, tuple(params)).fetchall()

    quizzes = [
        {
            "id": r["id"],
            "slug": r["slug"],
            "title": r["title"],
            "education_level": r["education_level"],
            "class_label": r["class_label"],
            "subject": r["subject"],
            "chapter": r["chapter"],
            "description": r["description"],
            "pass_percentage": r["pass_percentage"],
            "question_count": r["question_count"],
            "best_percentage": r["best_percentage"],
            "attempt_count": r["attempt_count"] or 0,
            "max_points_earned": r["max_points_earned"] or 0,
        }
        for r in rows
    ]
    return jsonify({"quizzes": quizzes}), 200


@tasks_tests_bp.route("/quizzes/<int:quiz_id>", methods=["GET"])
@token_required
def get_quiz_questions(quiz_id: int):
    """Fetch quiz questions without exposing correct answers before submission."""
    with get_db_connection() as conn:
        quiz = conn.execute("SELECT * FROM quizzes WHERE id = ?", (quiz_id,)).fetchone()
        if not quiz:
            return jsonify({"error": "Quiz not found."}), 404

        q_rows = conn.execute(
            "SELECT id, question_text, options_json FROM quiz_questions WHERE quiz_id = ? ORDER BY id ASC",
            (quiz_id,),
        ).fetchall()

    questions = [
        {
            "id": r["id"],
            "question_text": r["question_text"],
            "options": json.loads(r["options_json"]),
        }
        for r in q_rows
    ]
    return jsonify(
        {
            "quiz": {
                "id": quiz["id"],
                "title": quiz["title"],
                "class_label": quiz["class_label"],
                "subject": quiz["subject"],
                "chapter": quiz["chapter"],
                "description": quiz["description"],
                "pass_percentage": quiz["pass_percentage"],
            },
            "questions": questions,
        }
    ), 200


@tasks_tests_bp.route("/quizzes/<int:quiz_id>/submit", methods=["POST"])
@token_required
def submit_quiz(quiz_id: int):
    """Validate quiz answers on the server and award verified points (+20 pass, +30 perfect)."""
    user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    submitted_answers = data.get("answers") or {}
    if not isinstance(submitted_answers, dict):
        return jsonify({"error": "Invalid answers format."}), 400

    with get_db_connection() as conn:
        quiz = conn.execute("SELECT * FROM quizzes WHERE id = ?", (quiz_id,)).fetchone()
        if not quiz:
            return jsonify({"error": "Quiz not found."}), 404

        q_rows = conn.execute(
            """
            SELECT id, question_text, options_json, correct_option, explanation
            FROM quiz_questions
            WHERE quiz_id = ?
            ORDER BY id ASC
            """,
            (quiz_id,),
        ).fetchall()

        if not q_rows:
            return jsonify({"error": "This quiz has no questions yet."}), 400

        unanswered = [
            q["id"]
            for q in q_rows
            if str(q["id"]) not in submitted_answers and q["id"] not in submitted_answers
        ]
        if unanswered:
            return jsonify(
                {"error": "Please answer all questions before submitting the test."}
            ), 400

        score = 0
        review = []
        for q in q_rows:
            raw_sel = submitted_answers.get(str(q["id"]), submitted_answers.get(q["id"]))
            try:
                selected_idx = int(raw_sel)
            except (TypeError, ValueError):
                return jsonify({"error": "Invalid answer option selected."}), 400

            is_correct = selected_idx == q["correct_option"]
            if is_correct:
                score += 1

            review.append(
                {
                    "question_id": q["id"],
                    "question_text": q["question_text"],
                    "options": json.loads(q["options_json"]),
                    "selected_option": selected_idx,
                    "correct_option": q["correct_option"],
                    "is_correct": is_correct,
                    "explanation": q["explanation"],
                }
            )

        total_questions = len(q_rows)
        percentage = round((score / total_questions) * 100)
        passed = percentage >= quiz["pass_percentage"]

        # Anti-farming verified points: 20 for pass, 30 total for 100% perfect score
        prev_row = conn.execute(
            "SELECT COALESCE(MAX(points_awarded), 0) AS max_pts FROM quiz_attempts WHERE user_id = ? AND quiz_id = ?",
            (user_id, quiz_id),
        ).fetchone()
        prev_max_pts = prev_row["max_pts"] if prev_row else 0

        target_pts = 30 if percentage == 100 else (20 if passed else 0)
        points_now = max(0, target_pts - prev_max_pts)

        conn.execute(
            """
            INSERT INTO quiz_attempts (
                user_id, quiz_id, score, total_questions, percentage, passed, points_awarded
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                quiz_id,
                score,
                total_questions,
                percentage,
                1 if passed else 0,
                target_pts if target_pts > prev_max_pts else prev_max_pts,
            ),
        )

        if points_now > 0:
            activity_label = (
                f"Perfect Score (100%) on {quiz['title']}"
                if percentage == 100
                else f"Passed Mini Test: {quiz['title']}"
            )
            award_points(
                conn,
                user_id=user_id,
                activity_type="quiz_perfect" if percentage == 100 else "quiz_pass",
                title=activity_label,
                points=points_now,
                notes=f"Score: {score}/{total_questions} ({percentage}%)",
            )

        newly_unlocked = sync_milestone_achievements(conn, user_id)
        conn.commit()

    return jsonify(
        {
            "score": score,
            "total_questions": total_questions,
            "percentage": percentage,
            "passed": passed,
            "points_awarded": points_now,
            "review": review,
            "newly_unlocked": newly_unlocked,
            "message": (
                f"Perfect score ({percentage}%)! +{points_now} verified points awarded."
                if percentage == 100 and points_now > 0
                else f"Passed with {percentage}%! +{points_now} verified points awarded."
                if passed and points_now > 0
                else f"Scored {score}/{total_questions} ({percentage}%)."
            ),
        }
    ), 200
