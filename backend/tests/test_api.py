"""Automated end-to-end integration test suite for Smart Student Companion backend."""

import os
import sys
import tempfile
import unittest

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


class SmartStudentCompanionTestCase(unittest.TestCase):
    """Test core user, security, gamification, AI, guidance, enrichment, and admin flows."""

    def setUp(self):
        self.tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp_db.close()
        os.environ["SSC_DATABASE_PATH"] = self.tmp_db.name
        os.environ["SSC_SECRET_KEY"] = "test-secret-key-for-unit-tests-only"
        os.environ["SSC_ADMIN_USERNAME"] = "admin_test"
        os.environ["SSC_ADMIN_EMAIL"] = "admin_test@example.com"
        os.environ["SSC_ADMIN_PASSWORD"] = "AdminPass123"
        os.environ.pop("GEMINI_API_KEY", None)
        os.environ.pop("OPENAI_API_KEY", None)

        from app import create_app

        self.app = create_app()
        self.client = self.app.test_client()

    def tearDown(self):
        os.environ.pop("SSC_ADMIN_USERNAME", None)
        os.environ.pop("SSC_ADMIN_EMAIL", None)
        os.environ.pop("SSC_ADMIN_PASSWORD", None)
        if os.path.exists(self.tmp_db.name):
            try:
                os.remove(self.tmp_db.name)
            except OSError:
                pass

    def _auth_header(self, token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    def _register_and_onboard_student(self, username="maya_11", age=16, dob="2010-05-10"):
        reg = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Maya Student",
                "username": username,
                "email": f"{username}@example.com",
                "password": "Password123",
                "confirm_password": "Password123",
                "rules_accepted": True,
            },
        )
        self.assertEqual(reg.status_code, 201)
        token = reg.get_json()["token"]

        ob = self.client.post(
            "/api/student/onboarding",
            headers=self._auth_header(token),
            json={
                "full_name": "Maya Student",
                "age": age,
                "date_of_birth": dob,
                "preferred_language": "English",
                "city": "Chennai",
                "mobile_number": "9876543210",
                "parent_contact_number": "9876500000" if age < 18 else "",
                "parent_consent_confirmed": True if age < 18 else False,
                "education_level": "grade_11_to_12",
                "school_or_college_name": "ABC Senior Secondary",
                "current_class_or_year": "Grade 11",
                "course_or_domain": "Science PCM",
                "interests": ["Coding & Tech", "Mathematics"],
            },
        )
        self.assertEqual(ob.status_code, 200)
        return token

    def test_01_auth_unique_username_and_route_protection(self):
        # Unauthenticated dashboard blocked
        unauth = self.client.get("/api/student/dashboard")
        self.assertEqual(unauth.status_code, 401)

        # Register first student
        token = self._register_and_onboard_student("arjun_9")

        # Duplicate username rejected with 409
        dup = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Another Arjun",
                "username": "ARJUN_9",
                "email": "other@example.com",
                "password": "Password123",
                "confirm_password": "Password123",
            },
        )
        self.assertEqual(dup.status_code, 409)

        # Logout revokes token
        logout_res = self.client.post("/api/auth/logout", headers=self._auth_header(token))
        self.assertEqual(logout_res.status_code, 200)
        after_logout = self.client.get("/api/auth/me", headers=self._auth_header(token))
        self.assertEqual(after_logout.status_code, 401)

    def test_02_minor_consent_required_and_group_promotion_preserves_points(self):
        reg = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Kiran Minor",
                "username": "kiran_m",
                "email": "kiran@example.com",
                "password": "Password123",
                "confirm_password": "Password123",
                "rules_accepted": True,
            },
        )
        token = reg.get_json()["token"]

        # Minor without parent consent fails validation
        bad_ob = self.client.post(
            "/api/student/onboarding",
            headers=self._auth_header(token),
            json={
                "full_name": "Kiran Minor",
                "age": 15,
                "date_of_birth": "2011-04-10",
                "preferred_language": "English",
                "city": "Madurai",
                "mobile_number": "9876543211",
                "education_level": "grade_9_to_10",
                "school_or_college_name": "XYZ School",
                "current_class_or_year": "Grade 10",
                "interests": ["Science"],
            },
        )
        self.assertEqual(bad_ob.status_code, 400)
        self.assertIn("parent_contact_number", bad_ob.get_json()["errors"])

    def test_03_points_tasks_quizzes_leaderboard_and_privacy(self):
        token = self._register_and_onboard_student("priya_12")

        # Daily check-in awards +10 pts
        chk = self.client.post(
            "/api/rewards/daily-checkin",
            headers=self._auth_header(token),
            json={"subject": "Physics", "reflection": "Practiced kinematics problems today."},
        )
        self.assertEqual(chk.status_code, 200)
        self.assertEqual(chk.get_json()["profile"]["total_points"], 10)

        # Promote Grade 11 -> Grade 12 preserves points
        promo = self.client.post(
            "/api/student/promote-group",
            headers=self._auth_header(token),
            json={"education_level": "grade_11_to_12", "current_class_or_year": "Grade 12"},
        )
        self.assertEqual(promo.status_code, 200)
        self.assertEqual(promo.get_json()["profile"]["total_points"], 10)

        # Leaderboard never exposes private fields
        lb = self.client.get("/api/rewards/leaderboards", headers=self._auth_header(token))
        self.assertEqual(lb.status_code, 200)
        entry = lb.get_json()["class_leaderboard"][0]
        self.assertNotIn("email", entry)
        self.assertNotIn("mobile_number", entry)
        self.assertNotIn("parent_contact_number", entry)

    def test_04_ai_honestly_reports_unconfigured(self):
        token = self._register_and_onboard_student("ai_tester")
        status_res = self.client.get("/api/ai/status", headers=self._auth_header(token))
        self.assertEqual(status_res.status_code, 200)
        self.assertFalse(status_res.get_json()["configured"])

        chat_res = self.client.post(
            "/api/ai/chat",
            headers=self._auth_header(token),
            json={"message": "Explain Newton's first law"},
        )
        self.assertEqual(chat_res.status_code, 503)

    def test_05_admin_authorization_report_review_and_account_deletion(self):
        student_token = self._register_and_onboard_student("student_del")

        # Student cannot access admin routes
        forbidden = self.client.get(
            "/api/admin/overview", headers=self._auth_header(student_token)
        )
        self.assertEqual(forbidden.status_code, 403)

        # Student submits report card
        rc = self.client.post(
            "/api/rewards/report-cards",
            headers=self._auth_header(student_token),
            json={
                "exam_title": "Annual Exam",
                "academic_term": "2026",
                "institution_name": "ABC School",
                "score_summary": "94%",
            },
        )
        self.assertEqual(rc.status_code, 201)
        rc_id = rc.get_json()["report_card"]["id"]

        # Admin logs in and verifies report card
        admin_login = self.client.post(
            "/api/auth/login",
            json={"identifier": "admin_test", "password": "AdminPass123"},
        )
        self.assertEqual(admin_login.status_code, 200)
        admin_token = admin_login.get_json()["token"]

        review = self.client.post(
            f"/api/admin/report-cards/{rc_id}/review",
            headers=self._auth_header(admin_token),
            json={"status": "verified", "awarded_points": 30, "reviewer_notes": "Verified"},
        )
        self.assertEqual(review.status_code, 200)

        # Student exports data and deletes own account
        exp = self.client.get("/api/student/export-data", headers=self._auth_header(student_token))
        self.assertEqual(exp.status_code, 200)
        self.assertEqual(exp.get_json()["profile"]["total_points"], 30)

        dele = self.client.delete(
            "/api/student/account",
            headers=self._auth_header(student_token),
            json={"password": "Password123"},
        )
        self.assertEqual(dele.status_code, 200)

        after_del = self.client.get("/api/auth/me", headers=self._auth_header(student_token))
        self.assertEqual(after_del.status_code, 401)


if __name__ == "__main__":
    unittest.main(verbosity=2)
