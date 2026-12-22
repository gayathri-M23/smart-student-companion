import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  CheckSquare,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Layers,
  Loader2,
  Lock,
  Palette,
  Plus,
  Sparkles,
  Star,
  Sun,
  Trash2,
  TrendingUp,
  Trophy,
  UserCog,
  FileCheck2,
  Clock,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  addLearningProgress,
  deleteLearningProgress,
  fetchDashboardSummary,
  updateLearningProgress,
} from "../services/api";
import { EDUCATION_LEVEL_OPTIONS } from "../data/educationOptions";

const BADGE_ICONS = {
  Sparkles,
  CheckCircle2,
  CheckSquare,
  Flame,
  Award,
  Star,
  Trophy,
  Layers,
  FileCheck2,
  BookOpen,
  Crown,
  Zap,
  Gamepad2,
  Palette,
  Sun,
};

const QUICK_SHORTCUTS = [
  {
    title: "AI Study Assistant",
    desc: "Private subject doubts & notes",
    to: "/ai-assistant",
    icon: Bot,
    color: "from-violet-600 to-purple-700",
  },
  {
    title: "Study Materials",
    desc: "Notes, papers & worksheets",
    to: "/study-materials",
    icon: BookOpen,
    color: "from-blue-600 to-indigo-700",
  },
  {
    title: "Career Guidance",
    desc: "Courses, exams & pathways",
    to: "/career-guidance",
    icon: Compass,
    color: "from-navy-800 to-blue-700",
  },
  {
    title: "Games & Interests",
    desc: "Brain challenges & hobbies",
    to: "/games",
    icon: Gamepad2,
    color: "from-cyan-600 to-blue-600",
  },
  {
    title: "Help Centre",
    desc: "Guides, FAQs & support",
    to: "/help-centre",
    icon: HelpCircle,
    color: "from-purple-600 to-indigo-600",
  },
];

function getEducationLabel(levelKey) {
  return (
    EDUCATION_LEVEL_OPTIONS.find((item) => item.value === levelKey)?.label ||
    levelKey
  );
}

export default function StudentDashboardPage() {
  const { loadProfile } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newSubject, setNewSubject] = useState("");
  const [newTarget, setNewTarget] = useState("10");
  const [addingProgress, setAddingProgress] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await fetchDashboardSummary();
      setDashboard(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAddTracker = async (e) => {
    e.preventDefault();
    if (!newSubject.trim()) return;
    setAddingProgress(true);
    try {
      const res = await addLearningProgress({
        subject_name: newSubject.trim(),
        target_units: Number(newTarget) || 10,
      });
      setDashboard((prev) => ({
        ...prev,
        learning_progress: [...(prev?.learning_progress || []), res.item],
      }));
      setNewSubject("");
      setNewTarget("10");
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingProgress(false);
    }
  };

  const handleAdjustUnit = async (item, delta) => {
    const nextCompleted = Math.max(
      0,
      Math.min(item.target_units, item.completed_units + delta)
    );
    if (nextCompleted === item.completed_units) return;

    try {
      const res = await updateLearningProgress(item.id, {
        completed_units: nextCompleted,
      });
      setDashboard((prev) => {
        const updatedList = prev.learning_progress.map((p) =>
          p.id === item.id ? res.item : p
        );
        const totalTarget = updatedList.reduce((acc, cur) => acc + cur.target_units, 0);
        const totalDone = updatedList.reduce((acc, cur) => acc + cur.completed_units, 0);
        return {
          ...prev,
          learning_progress: updatedList,
          stats: {
            ...prev.stats,
            overall_progress_pct:
              totalTarget > 0 ? Math.round((totalDone / totalTarget) * 100) : 0,
          },
        };
      });
      loadProfile().catch(() => {});
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTracker = async (id) => {
    try {
      await deleteLearningProgress(id);
      setDashboard((prev) => {
        const updatedList = prev.learning_progress.filter((p) => p.id !== id);
        const totalTarget = updatedList.reduce((acc, cur) => acc + cur.target_units, 0);
        const totalDone = updatedList.reduce((acc, cur) => acc + cur.completed_units, 0);
        return {
          ...prev,
          learning_progress: updatedList,
          stats: {
            ...prev.stats,
            overall_progress_pct:
              totalTarget > 0 ? Math.round((totalDone / totalTarget) * 100) : 0,
          },
        };
      });
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading your personalized dashboard...
          </span>
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const { user, profile, stats, achievements, learning_progress, recent_activities, checked_in_today } =
    dashboard;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Welcome Banner */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
                <Layers className="h-3.5 w-3.5" />
                {profile.learning_group}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/25 px-3 py-1 text-xs font-semibold text-purple-100 border border-purple-400/30">
                <GraduationCap className="h-3.5 w-3.5" />
                {getEducationLabel(profile.education_level)} • {profile.current_class_or_year}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Welcome back, {profile.full_name}!
            </h1>
            <p className="max-w-2xl text-sm text-slate-200">
              {profile.school_or_college_name} • {profile.city} • Preferred Language:{" "}
              <strong className="text-white">{profile.preferred_language}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/rewards"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-purple to-brand-sky px-5 py-3 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95"
            >
              <CheckCircle2 className="h-4 w-4" />
              {checked_in_today ? "View Points & Leaderboards" : "Daily Check-In (+10 pts)"}
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20"
            >
              <UserCog className="h-4 w-4" />
              Edit Profile
            </Link>
          </div>
        </div>
      </section>

      {/* Top KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Points
            </span>
            <Trophy className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{stats.total_points}</p>
          <p className="mt-1 text-xs text-slate-500">
            Group Rank: #{stats.class_rank} among {stats.group_member_count} learner(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Learning Streak
            </span>
            <Flame className="h-5 w-5 text-orange-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">
            {stats.current_streak} <span className="text-base font-semibold text-slate-500">day(s)</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Best streak: {stats.longest_streak} day(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Achievements
            </span>
            <Award className="h-5 w-5 text-brand-purple" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">
            {stats.unlocked_achievements}
            <span className="text-base font-semibold text-slate-400">
              /{stats.total_achievements}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Verified milestone badges</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Learning Progress
            </span>
            <TrendingUp className="h-5 w-5 text-blue-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">
            {stats.overall_progress_pct}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-purple to-brand-sky transition-all"
              style={{ width: `${stats.overall_progress_pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Learning Progress + Daily Tasks & Profile Snapshot */}
        <div className="lg:col-span-7 space-y-6">
          {/* Learning Progress Tracker */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-navy-900">
                  Subject &amp; Skill Learning Progress
                </h2>
                <p className="text-xs text-slate-500">
                  Track chapters or milestones across your subjects and interests.
                </p>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-brand-purple">
                {learning_progress.length} Active Trackers
              </span>
            </div>

            {learning_progress.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                No trackers yet. Add a subject or skill below to track your learning progress.
              </p>
            ) : (
              <div className="space-y-3">
                {learning_progress.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-navy-900">{item.subject_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.completed_units} of {item.target_units} units completed ({item.percent}%)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustUnit(item, -1)}
                          disabled={item.completed_units <= 0}
                          className="h-7 w-7 rounded-lg border border-slate-200 bg-white text-sm font-bold text-navy-900 hover:bg-slate-100 disabled:opacity-40"
                          aria-label={`Decrease completed units for ${item.subject_name}`}
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustUnit(item, 1)}
                          disabled={item.completed_units >= item.target_units}
                          className="h-7 w-7 rounded-lg border border-slate-200 bg-white text-sm font-bold text-navy-900 hover:bg-slate-100 disabled:opacity-40"
                          aria-label={`Increase completed units for ${item.subject_name}`}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTracker(item.id)}
                          className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${item.subject_name} tracker`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-navy-800 via-brand-purple to-brand-sky transition-all"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add Tracker Form */}
            <form onSubmit={handleAddTracker} className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Add subject or skill (e.g., Algebra, Python)"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
              <input
                type="number"
                min="1"
                max="100"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                aria-label="Target units"
                title="Target units/chapters"
              />
              <button
                type="submit"
                disabled={addingProgress || !newSubject.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </form>
          </section>

          {/* Daily Tasks Status + Profile Info */}
          <section className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Daily Tasks &amp; Chapter Tests</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Pending tasks: <strong className="text-navy-900">{stats.pending_tasks_count ?? 0}</strong> • Completed: <strong className="text-emerald-700">{stats.completed_tasks_count ?? 0}</strong> • Tests passed: <strong className="text-brand-purple">{stats.passed_quizzes_count ?? 0}</strong>
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {checked_in_today
                    ? "Daily check-in completed (+10 pts)."
                    : "Complete a task, test, or daily reflection to earn verified points."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/tasks-tests"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Open Tasks &amp; Tests
                </Link>
                <Link
                  to="/rewards"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-purple-50 px-3.5 py-2 text-xs font-bold text-brand-purple hover:bg-purple-100"
                >
                  {checked_in_today ? "View Rewards" : "Daily Check-In"}
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-navy-900">Profile Snapshot</h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  <Lock className="h-3 w-3" />
                  Private
                </span>
              </div>
              <dl className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between gap-2">
                  <dt className="font-semibold text-slate-500">Username:</dt>
                  <dd className="font-bold text-navy-900">@{user.username}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="font-semibold text-slate-500">Domain:</dt>
                  <dd className="font-semibold text-navy-900 truncate">
                    {profile.course_or_domain || "General"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="font-semibold text-slate-500">Safety Mode:</dt>
                  <dd className="font-semibold text-navy-900">
                    {profile.is_minor ? "Minor Protected" : "Standard Private"}
                  </dd>
                </div>
              </dl>
              <Link
                to="/groups"
                className="inline-block text-xs font-bold text-brand-purple hover:underline pt-1"
              >
                Update Class / Learning Group &rarr;
              </Link>
            </div>
          </section>
        </div>

        {/* Right 5 cols: Achievements + Recent Activities */}
        <div className="lg:col-span-5 space-y-6">
          {/* Achievements */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Achievements</h2>
              <Link
                to="/rewards"
                className="text-xs font-bold text-brand-purple hover:underline"
              >
                View All &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {achievements.slice(0, 6).map((badge) => {
                const Icon = BADGE_ICONS[badge.icon] || Award;
                return (
                  <div
                    key={badge.code}
                    className={`rounded-2xl border p-3.5 transition-all ${
                      badge.unlocked
                        ? "border-purple-200 bg-gradient-to-br from-purple-50 to-sky-50"
                        : "border-slate-200 bg-slate-50/70 opacity-60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          badge.unlocked
                            ? "bg-brand-purple text-white"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="text-xs font-bold text-navy-900 leading-tight">
                        {badge.title}
                      </p>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-600 line-clamp-2">
                      {badge.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Activities */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Recent Activities</h2>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>

            {recent_activities.length === 0 ? (
              <p className="text-sm text-slate-500">
                Complete your first daily reflection or update your learning tracker to build your history.
              </p>
            ) : (
              <ul className="space-y-3">
                {recent_activities.map((act) => (
                  <li
                    key={act.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-navy-900">{act.title}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{act.detail}</p>
                    </div>
                    <span className="shrink-0 text-[10px] font-medium text-slate-400">
                      {act.timestamp ? act.timestamp.slice(0, 10) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Platform Shortcuts */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-navy-900">Learning &amp; Growth Shortcuts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_SHORTCUTS.map((sc) => {
            const Icon = sc.icon;
            return (
              <Link
                key={sc.to}
                to={sc.to}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${sc.color} text-white`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-navy-900 group-hover:text-brand-purple">
                  {sc.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">{sc.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
