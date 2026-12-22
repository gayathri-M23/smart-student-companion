"""CLI helper to create or promote an administrator account for Smart Student Companion."""

import getpass
import sys

from database import get_db_connection, init_db
from services.auth_service import EMAIL_PATTERN, USERNAME_PATTERN, hash_password


def main() -> int:
    init_db()
    print("=== Smart Student Companion — Admin Provisioning ===")
    full_name = input("Admin Full Name [Platform Administrator]: ").strip() or "Platform Administrator"
    username = input("Admin Username (3-24 chars, letters/numbers/_): ").strip()
    if not USERNAME_PATTERN.match(username):
        print("Error: Invalid username format.")
        return 1

    email = input("Admin Email: ").strip().lower()
    if not EMAIL_PATTERN.match(email):
        print("Error: Invalid email format.")
        return 1

    password = getpass.getpass("Admin Password (min 8 chars, letters + numbers): ")
    confirm = getpass.getpass("Confirm Password: ")
    if password != confirm or len(password) < 8:
        print("Error: Passwords must match and be at least 8 characters.")
        return 1

    pw_hash = hash_password(password)
    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)",
            (username, email),
        ).fetchone()
        if existing:
            conn.execute(
                """
                UPDATE users
                SET full_name = ?, password_hash = ?, role = 'admin',
                    rules_accepted = 1, onboarding_completed = 1, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                """,
                (full_name, pw_hash, existing["id"]),
            )
            print(f"Existing user '{username}' promoted to administrator.")
        else:
            conn.execute(
                """
                INSERT INTO users (
                    full_name, username, email, password_hash, role,
                    rules_accepted, rules_accepted_at, onboarding_completed
                )
                VALUES (?, ?, ?, ?, 'admin', 1, CURRENT_TIMESTAMP, 1)
                """,
                (full_name, username, email, pw_hash),
            )
            print(f"Administrator account '@{username}' created successfully.")
        conn.commit()
    return 0


if __name__ == "__main__":
    sys.exit(main())
