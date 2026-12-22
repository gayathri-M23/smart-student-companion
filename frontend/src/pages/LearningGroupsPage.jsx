import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Flame,
  History,
  Layers,
  Loader2,
  Lock,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { EDUCATION_LEVEL_OPTIONS } from "../data/educationOptions";
import { fetchStudentGroups, promoteStudentGroup } from "../services/api";

export default function LearningGroupsPage() {
  const { profile, loadProfile } = useAuth();
  const [groupData, setGroupData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [newLevel, setNewLevel] = useState(profile?.education_level || "grade_11_to_12");
  const [newClass, setNewClass] = useState(profile?.current_class_or_year || "");
  const [updating, setUpdating] = useState(false);

  const loadGroups = useCallback(async () => {
    try {
      const data = await fetchStudentGroups();
      setGroupData(data);
      setNewLevel(data.education_level);
      setNewClass(data.current_class_or_year);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const handlePromote = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!newClass.trim()) {
      setError("Please enter your updated class or academic year.");
      return;
    }

    setUpdating(true);
    try {
      const res = await promoteStudentGroup({
        education_level: newLevel,
        current_class_or_year: newClass.trim(),
      });
      setSuccess(res.message);
      await loadProfile();
      await loadGroups();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading your learning group...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <Layers className="h-3.5 w-3.5" />
              Automatic Student Group System
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {groupData?.current_group}
            </h1>
            <p className="text-sm text-slate-200">
              Current Class / Year: <strong className="text-white">{groupData?.current_class_or_year}</strong> • Your points ({profile?.total_points ?? 0} pts), badges, and history stay with you as you advance.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-sky-200">Preserved Points</p>
            <p className="text-2xl font-extrabold text-amber-300">
              {profile?.total_points ?? 0}
            </p>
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
        {/* Left 7 cols: All 7 Groups + Update Class Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Update Class / Academic Status */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                Update Class or Academic Status
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Moving from Grade 11 to Grade 12, finishing school, or entering college? Update your status below—your points, achievements, and learning history are automatically preserved.
              </p>
            </div>

            <form onSubmit={handlePromote} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="grp_level" className="block text-xs font-bold text-navy-900 mb-1.5">
                  Education Level
                </label>
                <select
                  id="grp_level"
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                >
                  {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="grp_class" className="block text-xs font-bold text-navy-900 mb-1.5">
                  New Class or Academic Year
                </label>
                <input
                  id="grp_class"
                  type="text"
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  placeholder="e.g., Grade 12 or 1st Year B.E."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={updating}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95 disabled:opacity-60"
                >
                  {updating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Updating Group...
                    </>
                  ) : (
                    <>
                      Update Academic Group
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* All 7 Groups Overview */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900">All Platform Student Groups</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(groupData?.groups || []).map((grp) => (
                <div
                  key={grp.key}
                  className={`rounded-2xl border p-4 transition-all ${
                    grp.is_current
                      ? "border-brand-purple bg-gradient-to-br from-purple-50 to-sky-50 shadow-sm"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-navy-900">{grp.name}</p>
                    {grp.is_current && (
                      <span className="shrink-0 rounded-full bg-brand-purple px-2.5 py-0.5 text-[10px] font-bold text-white">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <Users className="h-3.5 w-3.5 text-brand-purple" />
                    {grp.member_count} registered learner(s)
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 cols: Safe Group Peers + Group History */}
        <div className="lg:col-span-5 space-y-6">
          {/* Peers in Group */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Group Peers</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <Lock className="h-3 w-3" />
                No Private Info
              </span>
            </div>

            <div className="space-y-2.5">
              {(groupData?.peers || []).map((peer) => (
                <div
                  key={peer.username}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                    peer.is_current_user
                      ? "border-purple-200 bg-purple-50/70"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 truncate">
                      {peer.full_name}{" "}
                      {peer.is_current_user && (
                        <span className="text-xs font-semibold text-brand-purple">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      @{peer.username} • {peer.current_class_or_year}
                    </p>
                  </div>
                  <div className="text-right shrink-0 pl-2">
                    <p className="text-xs font-extrabold text-navy-900 inline-flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {peer.total_points}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center justify-end gap-1">
                      <Flame className="h-3 w-3 text-orange-500" />
                      {peer.current_streak}d
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Transition History */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-brand-purple" />
              <h2 className="text-lg font-bold text-navy-900">Your Group History</h2>
            </div>

            <ul className="space-y-2.5">
              {(groupData?.group_history || []).map((item) => (
                <li
                  key={item.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
                >
                  <p className="font-bold text-navy-900">
                    {item.previous_group
                      ? `${item.previous_group} → ${item.new_group}`
                      : `Joined ${item.new_group}`}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {item.new_class_or_year} • {item.changed_at}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
