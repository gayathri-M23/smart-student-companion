"""Authentication routes: register, login, logout, username check, current user, and rules acceptance."""

import sqlite3
from flask import Blueprint, g, jsonify, request

from database import get_db_connection
from models.student_model import get_profile_by_user_id, serialize_user
from services.auth_service import (
    USERNAME_PATTERN,
    check_rate_limit,
    create_access_token,
    hash_password,
    token_required,
    validate_registration_payload,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/check-username", methods=["GET"])
def check_username():
    """Check whether a username is valid and currently available."""
    username = (request.args.get("username") or "").strip()
    if not USERNAME_PATTERN.match(username):
        return jsonify(
            {
                "available": False,
                "valid": False,
                "message": "Username must be 3–24 characters using only letters, numbers, or underscores.",
            }
        ), 200

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?)", (username,)
        ).fetchone()

    if existing:
        return jsonify(
            {
                "available": False,
                "valid": True,
                "message": "Username already exists. Please choose another unique username.",
            }
        ), 200

    return jsonify(
        {
            "available": True,
            "valid": True,
            "message": "Username is available.",
        }
    ), 200


@auth_bp.route("/register", methods=["POST"])
def register():
    """Register a new student account with unique username and hashed password."""
    client_ip = request.remote_addr or "local"
    if not check_rate_limit(f"register:{client_ip}", max_requests=15, window_seconds=60):
        return jsonify({"error": "Too many registration attempts. Please wait a minute and try again."}), 429

    data = request.get_json(silent=True) or {}
    errors = validate_registration_payload(data)
    if errors:
        return jsonify({"error": "Please fix the highlighted fields.", "errors": errors}), 400

    full_name = data["full_name"].strip()
    username = data["username"].strip()
    email = data["email"].strip().lower()
    password_hash = hash_password(data["password"])
    rules_accepted = 1 if data.get("rules_accepted") else 0

    with get_db_connection() as conn:
        existing_user = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?)", (username,)
        ).fetchone()
        if existing_user:
            return jsonify(
                {
                    "error": "Username already exists. Please choose a different username.",
                    "errors": {"username": "Username already exists. Please choose another."},
                }
            ), 409

        existing_email = conn.execute(
            "SELECT id FROM users WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()
        if existing_email:
            return jsonify(
                {
                    "error": "An account with this email already exists.",
                    "errors": {"email": "This email address is already registered."},
                }
            ), 409

        try:
            cursor = conn.execute(
                """
                INSERT INTO users (
                    full_name, username, email, password_hash, role,
                    rules_accepted, rules_accepted_at
                )
                VALUES (
                    ?, ?, ?, ?, 'student',
                    ?, CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END
                )
                """,
                (full_name, username, email, password_hash, rules_accepted, rules_accepted),
            )
            conn.commit()
            user_id = cursor.lastrowid
        except sqlite3.IntegrityError:
            return jsonify(
                {
                    "error": "Username or email already exists.",
                    "errors": {"username": "Username or email already exists."},
                }
            ), 409

        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

    token = create_access_token(user_id=user_id, username=username, role="student")
    return jsonify(
        {
            "message": "Account created successfully.",
            "token": token,
            "user": serialize_user(user_row),
            "profile": None,
        }
    ), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """Authenticate an existing user by username or email and return a JWT."""
    client_ip = request.remote_addr or "local"
    if not check_rate_limit(f"login:{client_ip}", max_requests=25, window_seconds=60):
        return jsonify({"error": "Too many login attempts. Please wait a minute and try again."}), 429

    data = request.get_json(silent=True) or {}
    identifier = (data.get("identifier") or "").strip()
    password = data.get("password") or ""

    errors = {}
    if not identifier:
        errors["identifier"] = "Please enter your username or email address."
    if not password:
        errors["password"] = "Please enter your password."
    if errors:
        return jsonify({"error": "Please enter your login credentials.", "errors": errors}), 400

    with get_db_connection() as conn:
        user_row = conn.execute(
            """
            SELECT * FROM users
            WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
            """,
            (identifier, identifier),
        ).fetchone()

    if not user_row or not verify_password(user_row["password_hash"], password):
        return jsonify({"error": "Invalid username/email or password."}), 401

    token = create_access_token(
        user_id=user_row["id"],
        username=user_row["username"],
        role=user_row["role"],
    )
    profile = get_profile_by_user_id(user_row["id"])
    return jsonify(
        {
            "message": "Login successful.",
            "token": token,
            "user": serialize_user(user_row),
            "profile": profile,
        }
    ), 200


@auth_bp.route("/logout", methods=["POST"])
@token_required
def logout():
    """Revoke the current JWT token so it cannot be reused."""
    jti = g.token_payload.get("jti")
    user_id = g.current_user["id"]
    if jti:
        with get_db_connection() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO revoked_tokens (jti, user_id) VALUES (?, ?)",
                (jti, user_id),
            )
            conn.commit()
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@token_required
def get_me():
    """Return the currently authenticated user and their private profile."""
    user = serialize_user(g.current_user)
    profile = get_profile_by_user_id(user["id"])
    return jsonify({"user": user, "profile": profile}), 200


@auth_bp.route("/accept-rules", methods=["POST"])
@token_required
def accept_rules():
    """Record that the authenticated student accepted the platform rules and guidelines."""
    user_id = g.current_user["id"]
    with get_db_connection() as conn:
        conn.execute(
            """
            UPDATE users
            SET rules_accepted = 1,
                rules_accepted_at = COALESCE(rules_accepted_at, CURRENT_TIMESTAMP),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (user_id,),
        )
        conn.commit()
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

    return jsonify(
        {
            "message": "Platform rules accepted.",
            "user": serialize_user(user_row),
        }
    ), 200
