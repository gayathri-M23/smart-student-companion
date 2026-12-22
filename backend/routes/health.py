from flask import Blueprint, jsonify

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.get("/health")
def health_check():
    """Return API readiness and current implementation phase status."""
    return jsonify(
        {
            "status": "ok",
            "service": "smart-student-companion-api",
            "phase": 1,
            "auth_ready": False,
            "message": "Backend skeleton is active. Full database & authentication endpoints arrive in Phase 2.",
        }
    )
