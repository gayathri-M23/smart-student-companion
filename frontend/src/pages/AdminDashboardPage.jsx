import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileCheck2,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { EDUCATION_LEVEL_OPTIONS } from "../data/educationOptions";
import {
  adminAdjustStudentPoints,
  adminCreateChallenge,
  adminCreateMaterial,
  adminCreateQuiz,
  adminDeleteChallenge,
  adminDeleteMaterial,
  adminDeleteQuiz,
  adminRemoveSubmission,
  adminReplySupportTicket,
  adminReviewReportCard,
  adminUpdateStudentGroup,
  downloadAdminReportCardFile,
  fetchAdminChallenges,
  fetchAdminMaterials,
  fetchAdminModeration,
  fetchAdminOverview,
  fetchAdminQuizzes,
  fetchAdminReportCards,
  fetchAdminStudents,
} from "../services/api";

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [overview, setOverview] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [reportCards, setReportCards] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [moderation, setModeration] = useState({ submissions: [], tickets: [] });

  // Student quick actions
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [groupForm, setGroupForm] = useState({
    education_level: "grade_11_to_12",
    current_class_or_year: "",
  });
  const [pointsForm, setPointsForm] = useState({ points: "20", reason: "" });

  // Report card review state
  const [rcDrafts, setRcDrafts] = useState({});

  // Content creation forms
  const [matForm, setMatForm] = useState({
    title: "",
    material_type: "notes",
    education_level: "grade_9_to_10",
    subject: "",
    chapter: "",
    language: "English",
    summary: "",
    content_body: "",
  });

  const [quizForm, setQuizForm] = useState({
    title: "",
    education_level: "grade_9_to_10",
    subject: "",
    chapter: "",
    question_text: "",
    opt0: "",
    opt1: "",
    opt2: "",
    opt3: "",
    correct_option: "0",
    explanation: "",
  });

  const [challengeForm, setChallengeForm] = useState({
    title: "",
    description: "",
    challenge_type: "daily",
    points: "15",
  });

  const [ticketReplies, setTicketReplies] = useState({});

  const loadAllAdminData = useCallback(async (searchQ = "") => {
    try {
      const [ov, st, rc, mat, qz, ch, mod] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminStudents(searchQ),
        fetchAdminReportCards(),
        fetchAdminMaterials(),
        fetchAdminQuizzes(),
        fetchAdminChallenges(),
        fetchAdminModeration(),
      ]);
      setOverview(ov);
      setStudents(st.students || []);
      setReportCards(rc.report_cards || []);
      setMaterials(mat.materials || []);
      setQuizzes(qz.quizzes || []);
      setChallenges(ch.challenges || []);
      setModeration(mod);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleSearchStudents = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchAdminStudents(studentSearch);
      setStudents(res.students || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGroupUpdate = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setError("");
    setSuccess("");
    try {
      const res = await adminUpdateStudentGroup(selectedStudentId, groupForm);
      setSuccess(res.message);
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePointsAdjust = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setError("");
    setSuccess("");
    try {
      const res = await adminAdjustStudentPoints(selectedStudentId, {
        points: Number(pointsForm.points),
        reason: pointsForm.reason,
      });
      setSuccess(res.message);
      setPointsForm({ points: "20", reason: "" });
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReviewRc = async (rcId, decision) => {
    setError("");
    setSuccess("");
    const draft = rcDrafts[rcId] || {};
    try {
      const res = await adminReviewReportCard(rcId, {
        status: decision,
        awarded_points: decision === "verified" ? Number(draft.points ?? 25) : 0,
        reviewer_notes: draft.notes || "",
      });
      setSuccess(res.message);
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateMaterial = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await adminCreateMaterial(matForm);
      setSuccess(res.message);
      setMatForm({
        title: "",
        material_type: "notes",
        education_level: "grade_9_to_10",
        subject: "",
        chapter: "",
        language: "English",
        summary: "",
        content_body: "",
      });
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await adminCreateQuiz({
        title: quizForm.title,
        education_level: quizForm.education_level,
        subject: quizForm.subject,
        chapter: quizForm.chapter,
        questions: [
          {
            question_text: quizForm.question_text,
            options: [quizForm.opt0, quizForm.opt1, quizForm.opt2, quizForm.opt3].filter(
              Boolean
            ),
            correct_option: Number(quizForm.correct_option),
            explanation: quizForm.explanation,
          },
        ],
      });
      setSuccess(res.message);
      setQuizForm({
        title: "",
        education_level: "grade_9_to_10",
        subject: "",
        chapter: "",
        question_text: "",
        opt0: "",
        opt1: "",
        opt2: "",
        opt3: "",
        correct_option: "0",
        explanation: "",
      });
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateChallenge = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await adminCreateChallenge({
        ...challengeForm,
        points: Number(challengeForm.points),
      });
      setSuccess(res.message);
      setChallengeForm({ title: "", description: "", challenge_type: "daily", points: "15" });
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTicketReply = async (ticketId) => {
    setError("");
    setSuccess("");
    const replyText = ticketReplies[ticketId] || "";
    try {
      const res = await adminReplySupportTicket(ticketId, {
        admin_reply: replyText,
        status: "resolved",
      });
      setSuccess(res.message);
      await loadAllAdminData(studentSearch);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading Administrator Console...
          </span>
        </div>
      </div>
    );
  }

  const stats = overview?.stats || {};

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-navy-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo dark to="/admin" />
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-purple-500/25 border border-purple-400/30 px-3 py-1 text-xs font-bold text-purple-200">
              <ShieldAlert className="h-3.5 w-3.5" />
              Admin Console
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-sky-200 hidden sm:inline">@{user?.username}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {[
            { id: "overview", label: "Overview & Activity" },
            { id: "students", label: "Students, Groups & Points" },
            { id: "reports", label: `Report Cards (${stats.pending_report_cards ?? 0})` },
            { id: "content", label: "Materials, Quizzes & Tasks" },
            { id: "moderation", label: `Moderation & Support (${stats.open_support_tickets ?? 0})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError("");
                setSuccess("");
              }}
              className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                tab === t.id
                  ? "bg-gradient-to-r from-navy-900 to-brand-purple text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-navy-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* TAB 1: OVERVIEW & ACTIVITY */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-slate-500">Registered Students</p>
                <p className="mt-2 text-3xl font-extrabold text-navy-900">
                  {stats.total_students ?? 0}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.onboarded_students ?? 0} onboarded • {stats.minor_students ?? 0} minors
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-slate-500">Pending Report Cards</p>
                <p className="mt-2 text-3xl font-extrabold text-amber-600">
                  {stats.pending_report_cards ?? 0}
                </p>
                <p className="text-xs text-slate-500 mt-1">Awaiting verification</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-slate-500">Open Support Tickets</p>
                <p className="mt-2 text-3xl font-extrabold text-brand-purple">
                  {stats.open_support_tickets ?? 0}
                </p>
                <p className="text-xs text-slate-500 mt-1">From Help Centre</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-slate-500">Learning Content</p>
                <p className="mt-2 text-3xl font-extrabold text-blue-700">
                  {(stats.total_materials ?? 0) + (stats.total_quizzes ?? 0)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.total_materials} materials • {stats.total_quizzes} quizzes
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
                <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-brand-purple" />
                  Recent Point Activity
                </h2>
                <ul className="space-y-2 text-xs">
                  {(overview?.recent_transactions || []).map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
                    >
                      <div>
                        <span className="font-bold text-navy-900">@{tx.username}</span>{" "}
                        <span className="text-slate-600">— {tx.title}</span>
                      </div>
                      <span className="font-bold text-emerald-700">{tx.points >= 0 ? `+${tx.points}` : tx.points} pts</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
                <h2 className="text-base font-bold text-navy-900">Admin Audit Log</h2>
                {(overview?.audit_logs || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No admin actions recorded yet.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {overview.audit_logs.map((log) => (
                      <li
                        key={log.id}
                        className="rounded-xl bg-slate-50 px-3.5 py-2.5 space-y-0.5"
                      >
                        <p className="font-bold text-navy-900">
                          @{log.admin_username} • {log.action}
                        </p>
                        <p className="text-slate-600">
                          {log.target_type} #{log.target_id} {log.details ? `— ${log.details}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: STUDENTS, GROUPS & POINTS */}
        {tab === "students" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                  <Users className="h-5 w-5 text-brand-purple" />
                  Registered Students ({students.length})
                </h2>
                <form onSubmit={handleSearchStudents} className="flex gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search username, city, group..."
                      className="rounded-xl border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-navy-900 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-navy-900 px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    Search
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5 px-2">Student</th>
                      <th className="py-2.5 px-2">Learning Group</th>
                      <th className="py-2.5 px-2">City</th>
                      <th className="py-2.5 px-2">Points</th>
                      <th className="py-2.5 px-2 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((st) => (
                      <tr
                        key={st.user_id}
                        className={selectedStudentId === st.user_id ? "bg-purple-50/70" : ""}
                      >
                        <td className="py-2.5 px-2">
                          <p className="font-bold text-navy-900">{st.full_name}</p>
                          <p className="text-slate-500">
                            @{st.username} {st.is_minor ? "(Minor)" : ""}
                          </p>
                        </td>
                        <td className="py-2.5 px-2">
                          <p className="font-semibold text-navy-900">{st.learning_group}</p>
                          <p className="text-slate-500">{st.current_class_or_year}</p>
                        </td>
                        <td className="py-2.5 px-2 text-slate-600">{st.city}</td>
                        <td className="py-2.5 px-2 font-bold text-amber-700">
                          {st.total_points} pts
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudentId(st.user_id);
                              setGroupForm({
                                education_level: st.education_level || "grade_11_to_12",
                                current_class_or_year:
                                  st.current_class_or_year !== "-" ? st.current_class_or_year : "",
                              });
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-1 font-bold text-navy-900 hover:bg-slate-100"
                          >
                            Select
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <aside className="lg:col-span-4 space-y-5">
              {selectedStudentId ? (
                <>
                  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                    <h3 className="text-sm font-bold text-navy-900">
                      Update Student Group (User #{selectedStudentId})
                    </h3>
                    <form onSubmit={handleGroupUpdate} className="space-y-3">
                      <select
                        value={groupForm.education_level}
                        onChange={(e) =>
                          setGroupForm((p) => ({ ...p, education_level: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900 outline-none"
                      >
                        {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={groupForm.current_class_or_year}
                        onChange={(e) =>
                          setGroupForm((p) => ({ ...p, current_class_or_year: e.target.value }))
                        }
                        placeholder="Class / Year (e.g., Grade 12)"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 outline-none"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-navy-900 py-2 text-xs font-bold text-white"
                      >
                        Update Group (Preserve Points)
                      </button>
                    </form>
                  </section>

                  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                    <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                      <Trophy className="h-4 w-4 text-amber-500" />
                      Manage Verified Points
                    </h3>
                    <form onSubmit={handlePointsAdjust} className="space-y-3">
                      <input
                        type="number"
                        value={pointsForm.points}
                        onChange={(e) =>
                          setPointsForm((p) => ({ ...p, points: e.target.value }))
                        }
                        placeholder="Points (+20 or -10)"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 outline-none"
                      />
                      <input
                        type="text"
                        value={pointsForm.reason}
                        onChange={(e) =>
                          setPointsForm((p) => ({ ...p, reason: e.target.value }))
                        }
                        placeholder="Audit reason (min 5 chars)"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 outline-none"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-brand-purple py-2 text-xs font-bold text-white"
                      >
                        Apply Points Adjustment
                      </button>
                    </form>
                  </section>
                </>
              ) : (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
                  Select any student from the table to update their learning group or adjust verified points.
                </div>
              )}
            </aside>
          </div>
        )}

        {/* TAB 3: REPORT CARD VERIFICATION */}
        {tab === "reports" && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-brand-purple" />
              Report Card Submissions ({reportCards.length})
            </h2>

            {reportCards.length === 0 ? (
              <p className="text-sm text-slate-500">No report cards submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {reportCards.map((rc) => {
                  const draft = rcDrafts[rc.id] || { points: "25", notes: "" };
                  return (
                    <div
                      key={rc.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-navy-900">
                            {rc.exam_title} — {rc.student_name} (@{rc.username})
                          </p>
                          <p className="text-xs text-slate-600">
                            {rc.institution_name} • {rc.academic_term} • Score:{" "}
                            <strong>{rc.score_summary}</strong>
                          </p>
                          {rc.original_filename && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadAdminReportCardFile(rc.id, rc.original_filename)
                              }
                              className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download {rc.original_filename}
                            </button>
                          )}
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                            rc.status === "verified"
                              ? "bg-emerald-100 text-emerald-800"
                              : rc.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {rc.status}
                        </span>
                      </div>

                      {rc.status === "pending" && (
                        <div className="grid gap-2 sm:grid-cols-4 items-center border-t border-slate-200 pt-3">
                          <input
                            type="number"
                            min="0"
                            max="200"
                            value={draft.points}
                            onChange={(e) =>
                              setRcDrafts((p) => ({
                                ...p,
                                [rc.id]: { ...draft, points: e.target.value },
                              }))
                            }
                            placeholder="Bonus pts"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
                          />
                          <input
                            type="text"
                            value={draft.notes}
                            onChange={(e) =>
                              setRcDrafts((p) => ({
                                ...p,
                                [rc.id]: { ...draft, notes: e.target.value },
                              }))
                            }
                            placeholder="Reviewer remarks (optional)"
                            className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleReviewRc(rc.id, "verified")}
                              className="flex-1 rounded-xl bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReviewRc(rc.id, "rejected")}
                              className="flex-1 rounded-xl bg-red-600 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: CONTENT MANAGEMENT (MATERIALS, QUIZZES, CHALLENGES) */}
        {tab === "content" && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Study Materials */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-brand-purple" />
                Publish Study Material
              </h2>
              <form onSubmit={handleCreateMaterial} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  value={matForm.title}
                  onChange={(e) => setMatForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Material title"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={matForm.education_level}
                    onChange={(e) =>
                      setMatForm((p) => ({ ...p, education_level: e.target.value }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 outline-none"
                  >
                    {EDUCATION_LEVEL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={matForm.material_type}
                    onChange={(e) =>
                      setMatForm((p) => ({ ...p, material_type: e.target.value }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 outline-none"
                  >
                    <option value="notes">Notes</option>
                    <option value="textbook">Textbook</option>
                    <option value="sample_paper">Sample Paper</option>
                    <option value="worksheet">Worksheet</option>
                    <option value="revision">Revision</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={matForm.subject}
                    onChange={(e) => setMatForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="Subject"
                    className="rounded-xl border border-slate-300 px-3 py-2 outline-none"
                  />
                  <input
                    type="text"
                    value={matForm.chapter}
                    onChange={(e) => setMatForm((p) => ({ ...p, chapter: e.target.value }))}
                    placeholder="Chapter"
                    className="rounded-xl border border-slate-300 px-3 py-2 outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  value={matForm.content_body}
                  onChange={(e) =>
                    setMatForm((p) => ({ ...p, content_body: e.target.value }))
                  }
                  placeholder="Full study notes or questions..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2.5 font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Material
                </button>
              </form>

              <div className="border-t border-slate-100 pt-3 space-y-2 max-h-56 overflow-y-auto">
                {materials.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-semibold text-navy-900">{m.title}</span>
                    <button
                      type="button"
                      onClick={() => adminDeleteMaterial(m.id).then(() => loadAllAdminData(studentSearch))}
                      className="text-slate-400 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Quizzes */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-navy-900">Create Chapter Quiz</h2>
              <form onSubmit={handleCreateQuiz} className="space-y-2 text-xs">
                <input
                  type="text"
                  value={quizForm.title}
                  onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Quiz title"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={quizForm.education_level}
                    onChange={(e) =>
                      setQuizForm((p) => ({ ...p, education_level: e.target.value }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 outline-none"
                  >
                    {EDUCATION_LEVEL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={quizForm.subject}
                    onChange={(e) => setQuizForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="Subject"
                    className="rounded-xl border border-slate-300 px-3 py-2 outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={quizForm.question_text}
                  onChange={(e) =>
                    setQuizForm((p) => ({ ...p, question_text: e.target.value }))
                  }
                  placeholder="Question text"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={quizForm.opt0}
                    onChange={(e) => setQuizForm((p) => ({ ...p, opt0: e.target.value }))}
                    placeholder="Option A"
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 outline-none"
                  />
                  <input
                    type="text"
                    value={quizForm.opt1}
                    onChange={(e) => setQuizForm((p) => ({ ...p, opt1: e.target.value }))}
                    placeholder="Option B"
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 outline-none"
                  />
                  <input
                    type="text"
                    value={quizForm.opt2}
                    onChange={(e) => setQuizForm((p) => ({ ...p, opt2: e.target.value }))}
                    placeholder="Option C"
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 outline-none"
                  />
                  <input
                    type="text"
                    value={quizForm.opt3}
                    onChange={(e) => setQuizForm((p) => ({ ...p, opt3: e.target.value }))}
                    placeholder="Option D"
                    className="rounded-xl border border-slate-300 px-2.5 py-1.5 outline-none"
                  />
                </div>
                <select
                  value={quizForm.correct_option}
                  onChange={(e) =>
                    setQuizForm((p) => ({ ...p, correct_option: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none"
                >
                  <option value="0">Correct: Option A</option>
                  <option value="1">Correct: Option B</option>
                  <option value="2">Correct: Option C</option>
                  <option value="3">Correct: Option D</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-purple py-2.5 font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Quiz
                </button>
              </form>

              <div className="border-t border-slate-100 pt-3 space-y-2 max-h-48 overflow-y-auto">
                {quizzes.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-semibold text-navy-900">
                      {q.title} ({q.question_count}Q)
                    </span>
                    <button
                      type="button"
                      onClick={() => adminDeleteQuiz(q.id).then(() => loadAllAdminData(studentSearch))}
                      className="text-slate-400 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Daily Tasks & Challenges */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-navy-900">
                Create Platform Task / Challenge
              </h2>
              <form onSubmit={handleCreateChallenge} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  value={challengeForm.title}
                  onChange={(e) =>
                    setChallengeForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="Task or challenge title"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={challengeForm.challenge_type}
                    onChange={(e) =>
                      setChallengeForm((p) => ({ ...p, challenge_type: e.target.value }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 outline-none"
                  >
                    <option value="daily">Daily Task</option>
                    <option value="weekly">Weekly Challenge</option>
                    <option value="creative">Creative Activity</option>
                  </select>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={challengeForm.points}
                    onChange={(e) =>
                      setChallengeForm((p) => ({ ...p, points: e.target.value }))
                    }
                    placeholder="Points"
                    className="rounded-xl border border-slate-300 px-3 py-2 outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  value={challengeForm.description}
                  onChange={(e) =>
                    setChallengeForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Instructions for students..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2.5 font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Publish Challenge
                </button>
              </form>

              <div className="border-t border-slate-100 pt-3 space-y-2 max-h-56 overflow-y-auto">
                {challenges.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-semibold text-navy-900">
                      {c.title} (+{c.points} pts)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        adminDeleteChallenge(c.id).then(() => loadAllAdminData(studentSearch))
                      }
                      className="text-slate-400 hover:text-red-600 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: MODERATION & SUPPORT */}
        {tab === "moderation" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-brand-purple" />
                Help Centre Support Tickets ({moderation.tickets?.length ?? 0})
              </h2>
              {(moderation.tickets || []).length === 0 ? (
                <p className="text-xs text-slate-500">No support tickets yet.</p>
              ) : (
                <div className="space-y-3">
                  {moderation.tickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-navy-900">
                          {t.subject} (@{t.username})
                        </span>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                          {t.status}
                        </span>
                      </div>
                      <p className="text-slate-600">{t.message}</p>
                      {t.admin_reply ? (
                        <p className="rounded-lg bg-white p-2 border border-emerald-200 text-emerald-900">
                          <strong>Replied:</strong> {t.admin_reply}
                        </p>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={ticketReplies[t.id] || ""}
                            onChange={(e) =>
                              setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))
                            }
                            placeholder="Write support reply..."
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleTicketReply(t.id)}
                            className="rounded-xl bg-brand-purple px-3.5 py-1.5 font-bold text-white"
                          >
                            Resolve
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-navy-900">
                Moderate Challenge Submissions ({moderation.submissions?.length ?? 0})
              </h2>
              {(moderation.submissions || []).length === 0 ? (
                <p className="text-xs text-slate-500">No challenge submissions to review.</p>
              ) : (
                <div className="space-y-2.5">
                  {moderation.submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-navy-900">
                          @{sub.username} — {sub.challenge_title}
                        </p>
                        <p className="text-slate-600 mt-1">{sub.submission_text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          adminRemoveSubmission(sub.id).then(() =>
                            loadAllAdminData(studentSearch)
                          )
                        }
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-bold text-red-700 hover:bg-red-100 shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
