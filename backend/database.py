"""SQLite database initialization and connection helpers for Smart Student Companion."""

import os
import sqlite3

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_DB_PATH = os.path.join(BASE_DIR, "smart_student_companion.db")

DEFAULT_ACHIEVEMENTS = [
    (
        "first_step",
        "Journey Begins",
        "Completed student onboarding and joined your learning group.",
        "Sparkles",
        0,
        "milestone",
    ),
    (
        "daily_learner",
        "First Daily Win",
        "Completed your first verified daily learning reflection.",
        "CheckCircle2",
        10,
        "consistency",
    ),
    (
        "streak_3",
        "3-Day Streak",
        "Maintained a 3-day continuous learning streak.",
        "Flame",
        0,
        "consistency",
    ),
    (
        "streak_7",
        "7-Day Scholar",
        "Maintained a full 7-day learning streak.",
        "Award",
        0,
        "consistency",
    ),
    (
        "points_50",
        "Rising Star",
        "Earned 50 or more verified learning points.",
        "Star",
        50,
        "points",
    ),
    (
        "points_150",
        "Knowledge Explorer",
        "Earned 150 or more verified learning points.",
        "Trophy",
        150,
        "points",
    ),
    (
        "group_advancer",
        "Level Up!",
        "Updated your class or education level while preserving points and history.",
        "Layers",
        0,
        "milestone",
    ),
    (
        "report_submitted",
        "Academic Achiever",
        "Submitted a report card for academic achievement verification.",
        "FileCheck2",
        0,
        "academic",
    ),
]


def get_db_path() -> str:
    """Return the configured SQLite database file path."""
    return os.environ.get("SSC_DATABASE_PATH", DEFAULT_DB_PATH)


def get_db_connection() -> sqlite3.Connection:
    """Create and return a SQLite connection with row access by column name."""
    conn = sqlite3.connect(get_db_path(), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    """Safely add a column to an existing SQLite table if it does not yet exist."""
    cols = {
        row["name"]
        for row in conn.execute(f"PRAGMA table_info({table});").fetchall()
    }
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition};")


def init_db() -> None:
    """Initialize and migrate SQLite tables for Phases 1–3."""
    with get_db_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS platform_meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                username TEXT NOT NULL UNIQUE COLLATE NOCASE,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'student',
                rules_accepted INTEGER NOT NULL DEFAULT 0,
                rules_accepted_at DATETIME,
                onboarding_completed INTEGER NOT NULL DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS revoked_tokens (
                jti TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                revoked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS student_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE,
                full_name TEXT NOT NULL,
                age INTEGER NOT NULL,
                date_of_birth TEXT NOT NULL,
                preferred_language TEXT NOT NULL,
                city TEXT NOT NULL,
                mobile_number TEXT NOT NULL,
                is_minor INTEGER NOT NULL DEFAULT 0,
                parent_contact_number TEXT,
                parent_consent_confirmed INTEGER NOT NULL DEFAULT 0,
                education_level TEXT NOT NULL,
                learning_group TEXT NOT NULL,
                school_or_college_name TEXT NOT NULL,
                current_class_or_year TEXT NOT NULL,
                course_or_domain TEXT NOT NULL DEFAULT '',
                degree TEXT NOT NULL DEFAULT '',
                department TEXT NOT NULL DEFAULT '',
                current_semester TEXT NOT NULL DEFAULT '',
                subjects TEXT NOT NULL DEFAULT '[]',
                interests TEXT NOT NULL DEFAULT '[]',
                total_points INTEGER NOT NULL DEFAULT 0,
                current_streak INTEGER NOT NULL DEFAULT 0,
                longest_streak INTEGER NOT NULL DEFAULT 0,
                last_checkin_date TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS student_group_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                previous_group TEXT,
                new_group TEXT NOT NULL,
                previous_class_or_year TEXT,
                new_class_or_year TEXT NOT NULL,
                changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS point_transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                activity_type TEXT NOT NULL,
                title TEXT NOT NULL,
                points INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'verified',
                notes TEXT NOT NULL DEFAULT '',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS achievements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                icon TEXT NOT NULL DEFAULT 'Award',
                points_threshold INTEGER NOT NULL DEFAULT 0,
                category TEXT NOT NULL DEFAULT 'milestone'
            );

            CREATE TABLE IF NOT EXISTS user_achievements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                achievement_id INTEGER NOT NULL,
                earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, achievement_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS learning_progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject_name TEXT NOT NULL,
                target_units INTEGER NOT NULL DEFAULT 10,
                completed_units INTEGER NOT NULL DEFAULT 0,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS report_cards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                exam_title TEXT NOT NULL,
                academic_term TEXT NOT NULL,
                institution_name TEXT NOT NULL,
                score_summary TEXT NOT NULL,
                remarks TEXT NOT NULL DEFAULT '',
                stored_filename TEXT NOT NULL DEFAULT '',
                original_filename TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'pending',
                awarded_points INTEGER NOT NULL DEFAULT 0,
                reviewer_notes TEXT NOT NULL DEFAULT '',
                submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                reviewed_at DATETIME,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS study_tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                subject TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT '',
                due_date TEXT,
                priority TEXT NOT NULL DEFAULT 'medium',
                status TEXT NOT NULL DEFAULT 'pending',
                completion_note TEXT NOT NULL DEFAULT '',
                points_awarded INTEGER NOT NULL DEFAULT 0,
                completed_at DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS platform_challenges (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                points INTEGER NOT NULL DEFAULT 50,
                challenge_type TEXT NOT NULL DEFAULT 'weekly',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS challenge_submissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                challenge_id INTEGER NOT NULL,
                submission_text TEXT NOT NULL,
                points_awarded INTEGER NOT NULL DEFAULT 0,
                submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, challenge_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (challenge_id) REFERENCES platform_challenges(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS quizzes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                education_level TEXT NOT NULL,
                class_label TEXT NOT NULL,
                subject TEXT NOT NULL,
                chapter TEXT NOT NULL,
                description TEXT NOT NULL,
                pass_percentage INTEGER NOT NULL DEFAULT 60,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS quiz_questions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                quiz_id INTEGER NOT NULL,
                question_text TEXT NOT NULL,
                options_json TEXT NOT NULL,
                correct_option INTEGER NOT NULL,
                explanation TEXT NOT NULL DEFAULT '',
                FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS quiz_attempts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                quiz_id INTEGER NOT NULL,
                score INTEGER NOT NULL,
                total_questions INTEGER NOT NULL,
                percentage INTEGER NOT NULL,
                passed INTEGER NOT NULL DEFAULT 0,
                points_awarded INTEGER NOT NULL DEFAULT 0,
                submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS study_materials (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                material_type TEXT NOT NULL,
                education_level TEXT NOT NULL,
                class_label TEXT NOT NULL,
                subject TEXT NOT NULL,
                chapter TEXT NOT NULL,
                language TEXT NOT NULL DEFAULT 'English',
                summary TEXT NOT NULL,
                content_body TEXT NOT NULL,
                source_note TEXT NOT NULL DEFAULT '',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS material_bookmarks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                material_id INTEGER NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, material_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (material_id) REFERENCES study_materials(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS ai_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                class_level TEXT NOT NULL DEFAULT '',
                subject TEXT NOT NULL DEFAULT '',
                lesson TEXT NOT NULL DEFAULT '',
                language TEXT NOT NULL DEFAULT 'English',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS ai_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                role TEXT NOT NULL,
                mode TEXT NOT NULL DEFAULT 'ask',
                content TEXT NOT NULL,
                provider TEXT NOT NULL DEFAULT '',
                model TEXT NOT NULL DEFAULT '',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (session_id) REFERENCES ai_sessions(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS career_preferences (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE,
                interests_text TEXT NOT NULL DEFAULT '',
                favourite_subjects TEXT NOT NULL DEFAULT '',
                preferred_domains TEXT NOT NULL DEFAULT '[]',
                future_ambitions TEXT NOT NULL DEFAULT '',
                skills_to_develop TEXT NOT NULL DEFAULT '',
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS grade12_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE,
                results_released INTEGER NOT NULL DEFAULT 0,
                stream TEXT NOT NULL DEFAULT 'science_pcm',
                math_mark REAL,
                physics_mark REAL,
                chemistry_mark REAL,
                biology_mark REAL,
                extra_subject_mark REAL,
                total_percentage REAL,
                preferred_courses TEXT NOT NULL DEFAULT '',
                preferred_domains TEXT NOT NULL DEFAULT '[]',
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS college_assignments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject TEXT NOT NULL,
                title TEXT NOT NULL,
                due_date TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                notes TEXT NOT NULL DEFAULT '',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS game_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                game_id TEXT NOT NULL,
                game_title TEXT NOT NULL,
                score INTEGER NOT NULL,
                max_score INTEGER NOT NULL,
                duration_seconds INTEGER NOT NULL DEFAULT 0,
                points_awarded INTEGER NOT NULL DEFAULT 0,
                played_date TEXT NOT NULL,
                played_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS interest_activities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                interest_id TEXT NOT NULL,
                reflection_text TEXT NOT NULL,
                points_awarded INTEGER NOT NULL DEFAULT 0,
                completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, interest_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS vacation_progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                module_id TEXT NOT NULL,
                reflection_text TEXT NOT NULL DEFAULT '',
                points_awarded INTEGER NOT NULL DEFAULT 0,
                completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, module_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS support_tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                category TEXT NOT NULL,
                subject TEXT NOT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'open',
                admin_reply TEXT NOT NULL DEFAULT '',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS admin_audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                admin_user_id INTEGER NOT NULL,
                action TEXT NOT NULL,
                target_type TEXT NOT NULL,
                target_id TEXT NOT NULL DEFAULT '',
                details TEXT NOT NULL DEFAULT '',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )

        # Migrate existing Phase 2 databases safely
        _ensure_column(conn, "student_profiles", "current_streak", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "student_profiles", "longest_streak", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "student_profiles", "last_checkin_date", "TEXT")

        for code, title, desc, icon, threshold, category in DEFAULT_ACHIEVEMENTS:
            conn.execute(
                """
                INSERT OR IGNORE INTO achievements (
                    code, title, description, icon, points_threshold, category
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (code, title, desc, icon, threshold, category),
            )

        from services.seed_phase4 import seed_phase4_content

        seed_phase4_content(conn)

        phase7_achievements = [
            (
                "game_explorer",
                "Balanced Thinker",
                "Completed an educational brain game with focus and healthy balance.",
                "Gamepad2",
                0,
                "games",
            ),
            (
                "hobby_explorer",
                "Creative Explorer",
                "Completed a practice challenge in Explore Your Interests.",
                "Palette",
                0,
                "interests",
            ),
            (
                "vacation_sprinter",
                "Vacation Achiever",
                "Completed a skill sprint in the Vacation Learning Group.",
                "Sun",
                0,
                "vacation",
            ),
        ]
        for code, title, desc, icon, threshold, category in phase7_achievements:
            conn.execute(
                """
                INSERT OR IGNORE INTO achievements (
                    code, title, description, icon, points_threshold, category
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (code, title, desc, icon, threshold, category),
            )

        conn.execute(
            """
            INSERT OR REPLACE INTO platform_meta (key, value, updated_at)
            VALUES ('phase', '8', CURRENT_TIMESTAMP);
            """
        )
        conn.commit()

        # Optional env-based admin bootstrap (never uses hardcoded fallback passwords)
        admin_username = (os.environ.get("SSC_ADMIN_USERNAME") or "").strip()
        admin_email = (os.environ.get("SSC_ADMIN_EMAIL") or "").strip().lower()
        admin_password = os.environ.get("SSC_ADMIN_PASSWORD") or ""
        if admin_username and admin_email and len(admin_password) >= 8:
            from werkzeug.security import generate_password_hash

            existing_admin = conn.execute(
                "SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)",
                (admin_username, admin_email),
            ).fetchone()
            if not existing_admin:
                conn.execute(
                    """
                    INSERT INTO users (
                        full_name, username, email, password_hash, role,
                        rules_accepted, rules_accepted_at, onboarding_completed
                    )
                    VALUES (?, ?, ?, ?, 'admin', 1, CURRENT_TIMESTAMP, 1)
                    """,
                    (
                        "Platform Administrator",
                        admin_username,
                        admin_email,
                        generate_password_hash(admin_password, method="pbkdf2:sha256", salt_length=16),
                    ),
                )
                conn.commit()
