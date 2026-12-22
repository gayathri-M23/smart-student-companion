import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { completeVacationSprint, fetchVacationLearning } from "../services/api";

export default function VacationLearningPage() {
  const { loadProfile } = useAuth();
  const [data, setData] = useState(null);
  const [reflections, setReflections] = useState({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadVacation = useCallback(async () => {
    try {
      const res = await fetchVacationLearning();
      setData(res);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVacation();
  }, [loadVacation]);

  const handleComplete = async (moduleId) => {
    setError("");
    setSuccess("");
    const text = (reflections[moduleId] || "").trim();
    if (text.length < 15) {
      setError("Please write at least 15 characters describing what you practiced in this sprint.");
      return;
    }

    setSubmittingId(moduleId);
    try {
      const res = await completeVacationSprint(moduleId, { reflection_text: text });
      setSuccess(res.message);
      await Promise.all([loadVacation(), loadProfile()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading Vacation Learning Group...
          </span>
        </div>
      </div>
    );
  }

  const modules = data?.modules || [];
  const pct =
    data?.total_count > 0
      ? Math.round((data.completed_count / data.total_count) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-200 border border-white/15">
                <Sun className="h-3.5 w-3.5" />
                Vacation Learning Group (Post-Grade 12)
              </span>
              {data?.is_primary_group && (
                <span className="rounded-full bg-emerald-400/20 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-200">
                  Your Active Group
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Turn Your Admission Wait Into a Growth Season
            </h1>
            <p className="text-sm text-slate-200 max-w-2xl">
              Built for Grade 12 graduates awaiting college admission (and open to all learners): coding starters, communication, English fluency, creative thinking, hobbies, and college prep.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-center shrink-0">
            <p className="text-xs text-sky-200">Sprints Completed</p>
            <p className="text-2xl font-extrabold text-white">
              {data?.completed_count ?? 0} / {data?.total_count ?? 0} ({pct}%)
            </p>
          </div>
        </div>
      </section>

      {!data?.is_primary_group && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-xs sm:text-sm text-navy-900">
          <span>
            You are currently in <strong>{data?.learning_group}</strong>, and you are welcome to complete any Vacation Learning sprint for verified points!
          </span>
          <Link
            to="/grade12-support"
            className="font-bold text-brand-purple hover:underline"
          >
            Visit Grade 12 Support &rarr;
          </Link>
        </div>
      )}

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

      <div className="grid gap-5 md:grid-cols-2">
        {modules.map((mod) => (
          <article
            key={mod.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-[11px] font-bold text-brand-purple">
                  {mod.category}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {mod.duration}
                  </span>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-extrabold text-amber-700">
                    +{mod.points} pts
                  </span>
                </div>
              </div>

              <h2 className="text-base font-bold text-navy-900">{mod.title}</h2>
              <p className="text-xs leading-relaxed text-slate-600">{mod.overview}</p>

              <ul className="space-y-1.5 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-700">
                {mod.tasks.map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-brand-purple shrink-0 mt-0.5" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            {mod.completed ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs space-y-1">
                <p className="font-bold text-emerald-800 inline-flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4" />
                  Completed (+{mod.points} pts)
                </p>
                <p className="text-slate-700">{mod.reflection_text}</p>
              </div>
            ) : (
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <textarea
                  rows={2}
                  value={reflections[mod.id] || ""}
                  onChange={(e) =>
                    setReflections((prev) => ({ ...prev, [mod.id]: e.target.value }))
                  }
                  placeholder="Share what you practiced or learned (min 15 characters)..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
                />
                <button
                  type="button"
                  disabled={submittingId === mod.id}
                  onClick={() => handleComplete(mod.id)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 to-brand-purple py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {submittingId === mod.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Complete Sprint (+{mod.points} pts)
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
