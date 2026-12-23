"""Flask application entry point for Smart Student Companion."""

import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.exceptions import HTTPException

from database import init_db
from routes.admin_routes import admin_bp
from routes.ai_routes import ai_bp
from routes.auth_routes import auth_bp
from routes.enrichment_routes import enrichment_bp
from routes.guidance_routes import guidance_bp
from routes.materials_routes import materials_bp
from routes.rewards_routes import rewards_bp
from routes.student_routes import student_bp
from routes.tasks_tests_routes import tasks_tests_bp

load_dotenv()


def create_app() -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.environ.get(
        "SSC_SECRET_KEY", "dev-only-change-in-production"
    )

    allowed_origins = [
        origin.strip()
        for origin in os.environ.get(
            "SSC_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]
    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
    )

    init_db()

    app.register_blueprint(auth_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(rewards_bp)
    app.register_blueprint(tasks_tests_bp)
    app.register_blueprint(materials_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(guidance_bp)
    app.register_blueprint(enrichment_bp)
    app.register_blueprint(admin_bp)

    @app.after_request
    def apply_security_headers(response):
        """Attach defensive security headers to every API response."""
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if request.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.errorhandler(HTTPException)
    def handle_http_exception(err):
        """Return clean JSON for HTTP errors like 404 without traceback noise."""
        if err.code == 404:
            return jsonify({"error": "Not found"}), 404
        return jsonify({"error": err.description}), err.code

    @app.errorhandler(Exception)
    def handle_unexpected_error(err):
        """Always return structured JSON on unexpected server errors."""
        app.logger.exception("Unhandled backend error: %s", err)
        return jsonify(
            {
                "error": f"Server error: {type(err).__name__}: {err}",
            }
        ), 500

    @app.route("/", methods=["GET", "HEAD"])
    def root_check():
        """Health check route for Render and root requests."""
        return jsonify(
            {
                "status": "ok",
                "service": "Smart Student Companion API",
            }
        ), 200

    @app.route("/favicon.ico", methods=["GET", "HEAD"])
    def favicon():
        """Avoid 404 log noise for browser favicon requests."""
        return "", 204

    @app.route("/api/health", methods=["GET"])
    def health_check():
        """Report backend availability and current implementation phase."""
        return jsonify(
            {
                "status": "ok",
                "application": "Smart Student Companion API",
                "tagline": "Your Learning Partner, Your Future Companion.",
                "phase": 8,
                "auth_ready": True,
                "message": "Phase 8 API server running with Admin Dashboard, Security Hardening, and Privacy Controls.",
            }
        ), 200

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"
    app.run(host="127.0.0.1", port=port, debug=debug)
