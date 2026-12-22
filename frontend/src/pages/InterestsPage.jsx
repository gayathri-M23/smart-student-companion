import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Palette,
  Send,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { completeInterestChallenge, fetchInterestsCatalog } from "../services/api";

export default function InterestsPage() {
  const { loadProfile } = useAuth();
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState("drawing");
  const [reflection, setReflection] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadInterests = useCallback(async () => {
    try {
      const res = await fetchInterestsCatalog();
      setData(res);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInterests();
  }, [loadInterests]);

  const handleComplete = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (reflection.trim().length < 15) {
      setError("Please write at least 15 characters describing your practice activity.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await completeInterestChallenge(selectedId, {
        reflection_text: reflection.trim(),
      });
      setSuccess(res.message);
      setReflection("");
      await Promise.all([loadInterests(), loadProfile()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading Explore Your Interests...
          </span>
        </div>
      </div>
    );
  }

  const interests = data?.interests || [];
  const active = interests.find((i) => i.id === selectedId) || interests[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <Palette className="h-3.5 w-3.5" />
              Explore Your Interests
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Discover Creative Hobbies &amp; Personal Strengths
            </h1>
            <p className="mt-1 text-sm text-slate-200 max-w-2xl">
              Explore 12 beginner-friendly paths across arts, coding, writing, communication, photography, music, sports, and logic—and earn +15 points per starter activity.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-center shrink-0">
            <p className="text-xs text-sky-200">Explored</p>
            <p className="text-2xl font-extrabold text-white">
              {data?.completed_count ?? 0} / {interests.length}
            </p>
          </div>
        </div>
      </section>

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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interest List */}
        <aside className="lg:col-span-4 space-y-2">
          <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Hobbies &amp; Skills ({interests.length})
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {interests.map((item) => {
              const isSelected = active?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setReflection("");
                    setError("");
                  }}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition-all ${
                    isSelected
                      ? "border-brand-purple bg-gradient-to-r from-navy-900 to-brand-purple text-white shadow-sm"
                      : "border-slate-200 bg-white text-navy-900 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">{item.title}</p>
                    <p
                      className={`text-[11px] ${
                        isSelected ? "text-sky-200" : "text-slate-500"
                      }`}
                    >
                      {item.category}
                    </p>
                  </div>
                  {item.completed && (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? "text-emerald-300" : "text-emerald-600"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Interest Detail */}
        {active && (
          <section className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-brand-purple">
                  {active.category}
                </span>
                {active.completed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Starter Activity Completed (+15 pts)
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-2xl font-extrabold text-navy-900">{active.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {active.beginner_explanation}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                  Beginner Learning Path
                </h3>
                <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-700">
                  {active.learning_path.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Hands-On Practice Activity
                </h3>
                <p className="text-xs leading-relaxed text-navy-900">{active.activity}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3">
              <h3 className="text-sm font-bold text-navy-900">
                Practice Challenge (+15 Creative Points)
              </h3>
              <p className="text-xs text-slate-600">{active.challenge_prompt}</p>

              {active.completed ? (
                <div className="rounded-xl border border-emerald-200 bg-white p-4 text-xs text-slate-700">
                  <p className="font-bold text-emerald-700 mb-1">Your Submitted Reflection:</p>
                  <p>{active.reflection_text}</p>
                </div>
              ) : (
                <form onSubmit={handleComplete} className="space-y-3">
                  <textarea
                    rows={3}
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    placeholder="Write your practice output or reflection (at least 15 characters)..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Complete Starter Challenge (+15 pts)
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
