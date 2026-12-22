# Smart Student Companion

**"Your Learning Partner, Your Future Companion."**

An AI-powered educational technology platform supporting students from Kindergarten (KG) to Grade 12, college students, and graduates — uniting academic support, skill development, career guidance, creativity, and future planning in one cohesive platform.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Lucide React icons
- **Backend:** Python Flask REST API, PyJWT authentication, Werkzeug PBKDF2-SHA256 password hashing
- **Database:** SQLite (`backend/smart_student_companion.db`)
- **AI Integration:** Server-side Google Gemini & OpenAI-compatible API architecture (`backend/services/ai_service.py`)

---

## Implemented Modules (Phases 1–8)

1. **Landing Page, Rules & Authentication:** Welcome showcase, 9 platform rules with acceptance flow, unique-username registration, secure login, and logout token revocation.
2. **Student Onboarding & Automatic Learning Groups:** Personal & academic onboarding with mandatory parent/guardian consent for minors under 18, automatic assignment across 7 learning groups (`KG to Grade 5`, `Grade 6 to Grade 8`, `Grade 9 to Grade 10`, `Grade 11 to Grade 12`, `Completed Grade 12`, `College Students`, `Graduates`), and group promotion preserving points and history.
3. **Personalized Student Dashboard & Gamification:** Sidebar dashboard, subject/skill progress trackers, daily learning reflections (`+10 pts`), learning streaks, achievement badges, class/city leaderboards (no private contact exposure), and report card submissions.
4. **Daily Tasks, Chapter Tests & Study Materials:** Task planner with verified completion notes, platform weekly/creative challenges, server-validated chapter quizzes (`+20` pass / `+30` perfect), and multi-filter Study Materials Library.
5. **Private AI Study Assistant:** Per-student private chat history, class/subject/lesson/language context, 8 tutoring modes, and honest server-side API configuration reporting.
6. **Career Guidance, Grade 12 & College Support:** 9 career fields with eligibility/exams/colleges/scholarships, Grade 12 marks & estimated cut-off helper + college comparison, and college semester assignment tracker + coding/internship/placement prep.
7. **Educational Games, Interests, Vacation Learning & Help Centre:** 7 timed brain games with healthy daily balance caps, 12 beginner hobby paths in Explore Your Interests, 10 post-Grade 12 Vacation Learning sprints, FAQs, and persisted Help Centre support tickets.
8. **Admin Dashboard, Security & Privacy Controls:** Role-protected `/admin` console (students, group management, points adjustment, report card review & file download, material/quiz/challenge publishing, moderation, support replies, audit logs), HTTP security headers, auth rate limiting, and student data export (`JSON`) + account deletion.

---

## Local Setup & Running

### One-Click Start (Windows)
Double-click `start-app.bat` in the project root to start both the Flask backend (`http://127.0.0.1:5000`) and Vite frontend (`http://localhost:5173`).

### Configure AI API & Optional Admin Bootstrap (`backend/.env`)
1. Copy `backend/.env.example` to `backend/.env`.
2. Add your real `GEMINI_API_KEY` or `OPENAI_API_KEY` and set a strong `SSC_SECRET_KEY`.
3. To create an **Administrator** account, either run:
   ```powershell
   cd backend
   .\venv\Scripts\python.exe create_admin.py
   ```
   or set `SSC_ADMIN_USERNAME`, `SSC_ADMIN_EMAIL`, and `SSC_ADMIN_PASSWORD` in `backend/.env` before starting the backend.

### Run Backend Automated Tests
```powershell
cd backend
.\venv\Scripts\python.exe -m unittest tests\test_api.py -v
```
