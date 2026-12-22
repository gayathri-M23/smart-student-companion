import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Crown,
  FileCheck2,
  Flame,
  Gamepad2,
  Layers,
  Loader2,
  Lock,
  Medal,
  Palette,
  Send,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Upload,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  fetchLeaderboards,
  fetchRewardsOverview,
  submitDailyCheckin,
  submitReportCard,
} from "../services/api";

const BADGE_ICONS = {
  Sparkles,
  CheckCircle2,
  CheckSquare,
  Flame,
  Award,
  Star,
  Trophy,
  FileCheck2,
  BookOpen,
  Crown,
  Layers,
  Zap,
  Gamepad2,
  Palette,
  Sun,
};

export default function RewardsPage() {
  const { profile, loadProfile } = useAuth();
  const [overview, setOverview] = useState(null);
  const [boards, setBoards] = useState(null);
  const [boardTab, setBoardTab] = useState("class");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Daily check-in state
  const [subject, setSubject] = useState("");
  const [reflection, setReflection] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);

  // Report card state
  const [rcForm, setRcForm] = useState({
    exam_title: "",
    academic_term: "",
    institution_name: profile?.school_or_college_name || "",
    score_summary: "",
    remarks: "",
  });
  const [rcFile, setRcFile] = useState(null);
  const [submittingRc, setSubmittingRc] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [ov, lb] = await Promise.all([
        fetchRewardsOverview(),
        fetchLeaderboards(),
      ]);
      setOverview(ov);
      setBoards(lb);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDailyCheckin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (reflection.trim().length < 10) {
      setError("Please write at least 10 characters about what you studied today.");
      return;
    }

    setCheckingIn(true);
    try {
      const res = await submitDailyCheckin({
        subject: subject.trim(),
        reflection: reflection.trim(),
      });
      setSuccess(res.message);
      setSubject("");
      setReflection("");
      await loadProfile();
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingIn(false);
    }
  };

  const handleReportCardSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !rcForm.exam_title.trim() ||
      !rcForm.academic_term.trim() ||
      !rcForm.institution_name.trim() ||
      !rcForm.score_summary.trim()
    ) {
      setError("Please complete all required report card fields.");
      return;
    }

    setSubmittingRc(true);
    try {
      const payload = new FormData();
      payload.append("exam_title", rcForm.exam_title.trim());
      payload.append("academic_term", rcForm.academic_term.trim());
      payload.append("institution_name", rcForm.institution_name.trim());
      payload.append("score_summary", rcForm.score_summary.trim());
      payload.append("remarks", rcForm.remarks.trim());
      if (rcFile) {
        payload.append("document", rcFile);
      }

      const res = await submitReportCard(payload);
      setSuccess(res.message);
      setRcForm((prev) => ({
        ...prev,
        exam_title: "",
        academic_term: "",
        score_summary: "",
        remarks: "",
      }));
      setRcFile(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingRc(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading points, badges, and leaderboards...
          </span>
        </div>
      </div>
    );
  }

  const activeLeaderboard =
    boardTab === "class"
      ? boards?.class_leaderboard || []
      : boards?.city_leaderboard || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Top Banner */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              Verified Points &amp; Reward System
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Points, Streaks &amp; Achievements
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Earn verified points through genuine study reflections, upcoming quizzes, and verified academic report cards.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
              <p className="text-[11px] text-sky-200">Points</p>
              <p className="text-2xl font-extrabold text-amber-300">
                {overview?.total_points ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
              <p className="text-[11px] text-sky-200">Streak</p>
              <p className="text-2xl font-extrabold text-white">
                {overview?.current_streak ?? 0}d
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
              <p className="text-[11px] text-sky-200">Best</p>
              <p className="text-2xl font-extrabold text-purple-200">
                {overview?.longest_streak ?? 0}d
              </p>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Daily Learning Check-In + Achievements + Point History */}
        <div className="lg:col-span-7 space-y-6">
          {/* Verified Daily Learning Check-In */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-navy-900">
                  Daily Learning Reflection (+10 Points)
                </h2>
                <p className="text-xs text-slate-600">
                  Share what you studied or practiced today to verify your daily check-in and extend your streak.
                </p>
              </div>
              {overview?.checked_in_today && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Done Today
                </span>
              )}
            </div>

            {overview?.checked_in_today ? (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 text-sm text-emerald-900">
                You have already earned today&apos;s +10 verified reflection points. Come back tomorrow to grow your streak!
              </div>
            ) : (
              <form onSubmit={handleDailyCheckin} className="space-y-3">
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject or skill studied (optional, e.g., Physics)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <textarea
                  rows={3}
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  placeholder="Write a brief reflection on what you learned or practiced today (at least 10 characters)..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <button
                  type="submit"
                  disabled={checkingIn}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
                >
                  {checkingIn ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Daily Reflection (+10 pts)
                    </>
                  )}
                </button>
              </form>
            )}
          </section>

          {/* Achievement Badges */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Achievement Badges</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(overview?.achievements || []).map((badge) => {
                const Icon = BADGE_ICONS[badge.icon] || Award;
                return (
                  <div
                    key={badge.code}
                    className={`rounded-2xl border p-4 ${
                      badge.unlocked
                        ? "border-purple-200 bg-gradient-to-br from-purple-50 to-sky-50"
                        : "border-slate-200 bg-slate-50/70 opacity-65"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          badge.unlocked
                            ? "bg-brand-purple text-white"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-navy-900">{badge.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{badge.description}</p>
                        <p className="mt-1.5 text-[11px] font-semibold text-brand-purple">
                          {badge.unlocked
                            ? `Unlocked ${badge.earned_at ? badge.earned_at.slice(0, 10) : ""}`
                            : "Locked"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Point History */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Verified Points Ledger</h2>
            {(overview?.transactions || []).length === 0 ? (
              <p className="text-sm text-slate-500">
                No points earned yet. Complete your daily reflection above to earn your first +10 points!
              </p>
            ) : (
              <ul className="space-y-2.5">
                {overview.transactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-navy-900">{tx.title}</p>
                      {tx.notes && (
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{tx.notes}</p>
                      )}
                      <p className="text-[11px] text-slate-400 mt-0.5">{tx.created_at}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-700">
                      +{tx.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right 5 cols: Leaderboards + Report Card Verification */}
        <div className="lg:col-span-5 space-y-6">
          {/* Class-wise & City-wise Leaderboards */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                <Medal className="h-5 w-5 text-amber-500" />
                Leaderboards
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <Lock className="h-3 w-3" />
                Privacy Safe
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setBoardTab("class")}
                className={`rounded-xl py-2 text-xs font-bold transition-all ${
                  boardTab === "class"
                    ? "bg-white text-navy-900 shadow-sm"
                    : "text-slate-600 hover:text-navy-900"
                }`}
              >
                Class / Group
              </button>
              <button
                type="button"
                onClick={() => setBoardTab("city")}
                className={`rounded-xl py-2 text-xs font-bold transition-all ${
                  boardTab === "city"
                    ? "bg-white text-navy-900 shadow-sm"
                    : "text-slate-600 hover:text-navy-900"
                }`}
              >
                City ({boards?.city})
              </button>
            </div>

            <p className="text-xs text-slate-500">
              {boardTab === "class"
                ? `Showing top verified learners in ${boards?.learning_group}.`
                : `Showing top verified learners in ${boards?.city}.`}{" "}
              Contact details are never displayed.
            </p>

            <div className="space-y-2">
              {activeLeaderboard.map((entry) => (
                <div
                  key={`${boardTab}-${entry.username}`}
                  className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
                    entry.is_current_user
                      ? "border-brand-purple bg-purple-50/70"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        entry.rank === 1
                          ? "bg-amber-400 text-navy-950"
                          : entry.rank === 2
                          ? "bg-slate-300 text-navy-950"
                          : entry.rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      #{entry.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy-900 truncate">
                        {entry.full_name} {entry.is_current_user ? "(You)" : ""}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        @{entry.username} • {entry.current_class_or_year}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pl-2">
                    <p className="text-xs font-extrabold text-navy-900">
                      {entry.total_points} pts
                    </p>
                    <p className="text-[11px] text-slate-500">{entry.current_streak}d streak</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Report Card Submission */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 text-brand-purple" />
                Report Card Verification
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Submit your official report card for review to earn bonus academic achievement points once verified.
              </p>
            </div>

            <form onSubmit={handleReportCardSubmit} className="space-y-3">
              <input
                type="text"
                value={rcForm.exam_title}
                onChange={(e) => setRcForm((p) => ({ ...p, exam_title: e.target.value }))}
                placeholder="Exam title (e.g., Half-Yearly Exam)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={rcForm.academic_term}
                  onChange={(e) => setRcForm((p) => ({ ...p, academic_term: e.target.value }))}
                  placeholder="Term / Year (e.g., 2026)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <input
                  type="text"
                  value={rcForm.score_summary}
                  onChange={(e) => setRcForm((p) => ({ ...p, score_summary: e.target.value }))}
                  placeholder="Score / % (e.g., 92%)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>
              <input
                type="text"
                value={rcForm.institution_name}
                onChange={(e) => setRcForm((p) => ({ ...p, institution_name: e.target.value }))}
                placeholder="School / College name"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
              <input
                type="text"
                value={rcForm.remarks}
                onChange={(e) => setRcForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Notes (optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />

              <label className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 cursor-pointer hover:border-brand-purple">
                <span className="inline-flex items-center gap-2 truncate">
                  <Upload className="h-4 w-4 text-brand-purple shrink-0" />
                  {rcFile ? rcFile.name : "Attach report card (PDF/PNG/JPG, max 2MB, optional)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setRcFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              <button
                type="submit"
                disabled={submittingRc}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {submittingRc ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit for Verification"
                )}
              </button>
            </form>

            {(overview?.report_cards || []).length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Submitted Report Cards
                </h3>
                {overview.report_cards.map((rc) => (
                  <div
                    key={rc.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-navy-900">{rc.exam_title}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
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
                    <p className="text-slate-600">
                      {rc.academic_term} • Score: <strong>{rc.score_summary}</strong>
                    </p>
                    {rc.original_filename && (
                      <p className="text-[11px] text-slate-500">File: {rc.original_filename}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
