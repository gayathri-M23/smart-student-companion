"""Authentication, password hashing, JWT issuance, and route protection helpers."""

from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from functools import wraps
import re
import time
from typing import Optional
import uuid

from flask import current_app, g, jsonify, request
import jwt
from werkzeug.security import check_password_hash, generate_password_hash

from database import get_db_connection

USERNAME_PATTERN = re.compile(r"^[a-zA-Z0-9_]{3,24}$")
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
_RATE_BUCKETS: dict[str, deque] = defaultdict(deque)


def check_rate_limit(bucket_key: str, max_requests: int = 20, window_seconds: int = 60) -> bool:
    """Return True if within rate limit, False if exceeded."""
    now = time.monotonic()
    q = _RATE_BUCKETS[bucket_key]
    cutoff = now - window_seconds
    while q and q[0] < cutoff:
        q.popleft()
    if len(q) >= max_requests:
        return False
    q.append(now)
    return True


def hash_password(password: str) -> str:
    """Hash a plaintext password securely using Werkzeug."""
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password_hash: str, password: str) -> bool:
    """Verify a plaintext password against its stored hash."""
    return check_password_hash(password_hash, password)


def validate_registration_payload(data: dict) -> dict:
    """Validate registration input fields and return a dict of field errors."""
    errors = {}
    full_name = (data.get("full_name") or "").strip()
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""

    if len(full_name) < 2 or len(full_name) > 100:
        errors["full_name"] = "Full name must be between 2 and 100 characters."

    if not username:
        errors["username"] = "Unique username is required."
    elif not USERNAME_PATTERN.match(username):
        errors["username"] = (
            "Username must be 3–24 characters using only letters, numbers, or underscores."
        )

    if not email:
        errors["email"] = "Email address is required."
    elif not EMAIL_PATTERN.match(email):
        errors["email"] = "Please enter a valid email address."

    if len(password) < 8 or not re.search(r"[A-Za-z]", password) or not re.search(r"[0-9]", password):
        errors["password"] = (
            "Password must be at least 8 characters and include both letters and numbers."
        )

    if not confirm_password:
        errors["confirm_password"] = "Please confirm your password."
    elif password != confirm_password:
        errors["confirm_password"] = "Passwords do not match."

    return errors


def create_access_token(user_id: int, username: str, role: str) -> str:
    """Create a signed JWT access token for an authenticated user."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "username": username,
        "role": role,
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=24)).timestamp()),
    }
    token = jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")
    if isinstance(token, bytes):
        token = token.decode("utf-8")
    return token


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT access token."""
    return jwt.decode(
        token,
        current_app.config["SECRET_KEY"],
        algorithms=["HS256"],
    )


def extract_bearer_token() -> Optional[str]:
    """Extract the Bearer token from the Authorization header."""
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    return token or None


def token_required(fn):
    """Protect an API endpoint, verifying JWT signature, expiry, and revocation."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = extract_bearer_token()
        if not token:
            return jsonify({"error": "Authentication required. Please log in."}), 401

        try:
            payload = decode_access_token(token)
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid authentication token."}), 401

        jti = payload.get("jti")
        try:
            user_id = int(payload.get("sub", 0))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid authentication token."}), 401

        with get_db_connection() as conn:
            revoked = conn.execute(
                "SELECT jti FROM revoked_tokens WHERE jti = ?", (jti,)
            ).fetchone()
            if revoked:
                return jsonify({"error": "Session has been logged out. Please log in again."}), 401

            user = conn.execute(
                """
                SELECT id, full_name, username, email, role,
                       rules_accepted, rules_accepted_at, onboarding_completed, created_at
                FROM users
                WHERE id = ?
                """,
                (user_id,),
            ).fetchone()

        if not user:
            return jsonify({"error": "Account no longer exists."}), 401

        g.current_user = dict(user)
        g.token_payload = payload
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    """Protect an API endpoint so only authenticated administrators can access it."""

    @wraps(fn)
    @token_required
    def wrapper(*args, **kwargs):
        if g.current_user.get("role") != "admin":
            return jsonify(
                {"error": "Administrator authorization required for this resource."}
            ), 403
        return fn(*args, **kwargs)

    return wrapper
