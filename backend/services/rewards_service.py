"""Gamification, points ledger, streaks, achievements, and activity feed helpers."""

from typing import Any, Dict, List, Optional


def award_points(
    conn: Any,
    user_id: int,
    activity_type: str,
    title: str,
    points: int,
    notes: str = "",
) -> None:
    """Record a verified point transaction and increment the student's total_points."""
    conn.execute(
        """
        INSERT INTO point_transactions (user_id, activity_type, title, points, status, notes)
        VALUES (?, ?, ?, ?, 'verified', ?)
        """,
        (user_id, activity_type, title, points, notes),
    )
    conn.execute(
        """
        UPDATE student_profiles
        SET total_points = total_points + ?, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
        """,
        (points, user_id),
    )


def unlock_achievement(conn: Any, user_id: int, code: str) -> Optional[Dict[str, Any]]:
    """Unlock an achievement by code if not already earned; return badge dict if newly earned."""
    ach = conn.execute(
        "SELECT id, code, title, description, icon, category FROM achievements WHERE code = ?",
        (code,),
    ).fetchone()
    if not ach:
        return None

    existing = conn.execute(
        "SELECT id FROM user_achievements WHERE user_id = ? AND achievement_id = ?",
        (user_id, ach["id"]),
    ).fetchone()
    if existing:
        return None

    conn.execute(
        "INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)",
        (user_id, ach["id"]),
    )
    return dict(ach)


def sync_milestone_achievements(conn: Any, user_id: int) -> List[Dict[str, Any]]:
    """Evaluate all Phase 3 achievement rules and unlock any newly qualified badges."""
    profile = conn.execute(
        """
        SELECT total_points, current_streak, longest_streak
        FROM student_profiles
        WHERE user_id = ?
        """,
        (user_id,),
    ).fetchone()
    if not profile:
        return []

    newly_unlocked: List[Dict[str, Any]] = []

    def _try_unlock(code: str) -> None:
        badge = unlock_achievement(conn, user_id, code)
        if badge:
            newly_unlocked.append(badge)

    _try_unlock("first_step")

    has_checkin = conn.execute(
        "SELECT id FROM point_transactions WHERE user_id = ? AND activity_type = 'daily_checkin' LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_checkin:
        _try_unlock("daily_learner")

    best_streak = max(profile["current_streak"], profile["longest_streak"])
    if best_streak >= 3:
        _try_unlock("streak_3")
    if best_streak >= 7:
        _try_unlock("streak_7")

    if profile["total_points"] >= 50:
        _try_unlock("points_50")
    if profile["total_points"] >= 150:
        _try_unlock("points_150")

    group_transitions = conn.execute(
        "SELECT COUNT(*) AS cnt FROM student_group_history WHERE user_id = ? AND previous_group IS NOT NULL",
        (user_id,),
    ).fetchone()
    if group_transitions and group_transitions["cnt"] > 0:
        _try_unlock("group_advancer")

    has_report = conn.execute(
        "SELECT id FROM report_cards WHERE user_id = ? LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_report:
        _try_unlock("report_submitted")

    has_task = conn.execute(
        "SELECT id FROM study_tasks WHERE user_id = ? AND status = 'completed' LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_task:
        _try_unlock("task_finisher")

    has_pass = conn.execute(
        "SELECT id FROM quiz_attempts WHERE user_id = ? AND passed = 1 LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_pass:
        _try_unlock("quiz_pass")

    has_perfect = conn.execute(
        "SELECT id FROM quiz_attempts WHERE user_id = ? AND percentage = 100 LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_perfect:
        _try_unlock("perfect_scorer")

    has_challenge = conn.execute(
        "SELECT id FROM challenge_submissions WHERE user_id = ? LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_challenge:
        _try_unlock("challenge_winner")

    has_game = conn.execute(
        "SELECT id FROM game_sessions WHERE user_id = ? LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_game:
        _try_unlock("game_explorer")

    has_hobby = conn.execute(
        "SELECT id FROM interest_activities WHERE user_id = ? LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_hobby:
        _try_unlock("hobby_explorer")

    has_vacation = conn.execute(
        "SELECT id FROM vacation_progress WHERE user_id = ? LIMIT 1",
        (user_id,),
    ).fetchone()
    if has_vacation:
        _try_unlock("vacation_sprinter")

    return newly_unlocked


def get_user_achievements(conn: Any, user_id: int) -> List[Dict[str, Any]]:
    """Return all platform achievements along with unlock status for the student."""
    rows = conn.execute(
        """
        SELECT a.id, a.code, a.title, a.description, a.icon, a.points_threshold, a.category,
               ua.earned_at
        FROM achievements a
        LEFT JOIN user_achievements ua
          ON ua.achievement_id = a.id AND ua.user_id = ?
        ORDER BY a.id ASC
        """,
        (user_id,),
    ).fetchall()
    return [
        {
            "id": r["id"],
            "code": r["code"],
            "title": r["title"],
            "description": r["description"],
            "icon": r["icon"],
            "points_threshold": r["points_threshold"],
            "category": r["category"],
            "unlocked": r["earned_at"] is not None,
            "earned_at": r["earned_at"],
        }
        for r in rows
    ]


def get_point_transactions(conn: Any, user_id: int, limit: int = 25) -> List[Dict[str, Any]]:
    """Return recent point transactions for a student."""
    rows = conn.execute(
        """
        SELECT id, activity_type, title, points, status, notes, created_at
        FROM point_transactions
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT ?
        """,
        (user_id, limit),
    ).fetchall()
    return [dict(r) for r in rows]


def get_recent_activities(conn: Any, user_id: int, limit: int = 10) -> List[Dict[str, Any]]:
    """Build a unified chronological activity feed from points, group changes, and report cards."""
    activities: List[Dict[str, Any]] = []

    tx_rows = conn.execute(
        """
        SELECT id, title, points, activity_type, created_at
        FROM point_transactions
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT ?
        """,
        (user_id, limit),
    ).fetchall()
    for tx in tx_rows:
        activities.append(
            {
                "id": f"pt-{tx['id']}",
                "type": "points",
                "title": tx["title"],
                "detail": f"+{tx['points']} verified points",
                "timestamp": tx["created_at"],
            }
        )

    grp_rows = conn.execute(
        """
        SELECT id, previous_group, new_group, new_class_or_year, changed_at
        FROM student_group_history
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 5
        """,
        (user_id,),
    ).fetchall()
    for grp in grp_rows:
        activities.append(
            {
                "id": f"grp-{grp['id']}",
                "type": "group",
                "title": (
                    f"Advanced from {grp['previous_group']} to {grp['new_group']}"
                    if grp["previous_group"]
                    else f"Joined {grp['new_group']}"
                ),
                "detail": grp["new_class_or_year"],
                "timestamp": grp["changed_at"],
            }
        )

    rc_rows = conn.execute(
        """
        SELECT id, exam_title, status, submitted_at
        FROM report_cards
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 5
        """,
        (user_id,),
    ).fetchall()
    for rc in rc_rows:
        activities.append(
            {
                "id": f"rc-{rc['id']}",
                "type": "report_card",
                "title": f"Submitted report card: {rc['exam_title']}",
                "detail": f"Status: {rc['status'].capitalize()}",
                "timestamp": rc["submitted_at"],
            }
        )

    activities.sort(key=lambda item: item["timestamp"] or "", reverse=True)
    return activities[:limit]
