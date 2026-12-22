import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  Loader2,
  Save,
  Sparkles,
} from "lucide-react";
import { fetchCareerGuidance, saveCareerPreferences } from "../services/api";

export default function CareerGuidancePage() {
  const [data, setData] = useState(null);
  const [prefs, setPrefs] = useState({
    interests_text: "",
    favourite_subjects: "",
    preferred_domains: [],
    future_ambitions: "",
    skills_to_develop: "",
  });
  const [selectedDomainId, setSelectedDomainId] = useState("engineering");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadGuidance = useCallback(async () => {
    try {
      const res = await fetchCareerGuidance();
      setData(res);
      setPrefs(res.preferences);
      if (res.recommended_domain_ids?.length > 0) {
        setSelectedDomainId(res.recommended_domain_ids[0]);
      }
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGuidance();
  }, [loadGuidance]);

  const toggleDomain = (domainId) => {
    setPrefs((prev) => {
      const exists = prev.preferred_domains.includes(domainId);
      const next = exists
        ? prev.preferred_domains.filter((id) => id !== domainId)
        : [...prev.preferred_domains, domainId];
      return { ...prev, preferred_domains: next };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await saveCareerPreferences(prefs);
      setSuccess(res.message);
      setData((prev) => ({
        ...prev,
        preferences: res.preferences,
        recommended_domain_ids: res.recommended_domain_ids,
      }));
      if (res.recommended_domain_ids?.length > 0) {
        setSelectedDomainId(res.recommended_domain_ids[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading career guidance pathways...
          </span>
        </div>
      </div>
    );
  }

  const domains = data?.domains || [];
  const recommendedSet = new Set(data?.recommended_domain_ids || []);
  const activeDomain =
    domains.find((d) => d.id === selectedDomainId) || domains[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <Compass className="h-3.5 w-3.5" />
              Career Guidance &amp; Future Planning
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Discover Your Career &amp; Course Pathways
            </h1>
            <p className="mt-1 text-sm text-slate-200 max-w-2xl">
              Share your interests, favourite subjects, ambitions, and skills to explore 9 major career fields with entrance exams, eligibility, colleges, jobs, and scholarships.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/grade12-support"
              className="rounded-2xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
            >
              Grade 12 Support &rarr;
            </Link>
            <Link
              to="/college-support"
              className="rounded-2xl bg-gradient-to-r from-brand-purple to-brand-sky px-4 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95"
            >
              College Support &rarr;
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Career Interests Questionnaire */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div>
          <h2 className="text-lg font-bold text-navy-900">
            Tell Us About Your Interests &amp; Ambitions
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Save your preferences to highlight matching career domains below.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cg_interests" className="block text-xs font-bold text-navy-900 mb-1">
                Your Interests
              </label>
              <input
                id="cg_interests"
                type="text"
                value={prefs.interests_text}
                onChange={(e) => setPrefs((p) => ({ ...p, interests_text: e.target.value }))}
                placeholder="e.g., Robotics, Problem Solving, Drawing"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>

            <div>
              <label htmlFor="cg_subjects" className="block text-xs font-bold text-navy-900 mb-1">
                Favourite Subjects
              </label>
              <input
                id="cg_subjects"
                type="text"
                value={prefs.favourite_subjects}
                onChange={(e) => setPrefs((p) => ({ ...p, favourite_subjects: e.target.value }))}
                placeholder="e.g., Mathematics, Biology, Economics"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>

            <div>
              <label htmlFor="cg_ambitions" className="block text-xs font-bold text-navy-900 mb-1">
                Future Ambitions
              </label>
              <input
                id="cg_ambitions"
                type="text"
                value={prefs.future_ambitions}
                onChange={(e) => setPrefs((p) => ({ ...p, future_ambitions: e.target.value }))}
                placeholder="e.g., Software Architect, Doctor, Civil Servant"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>

            <div>
              <label htmlFor="cg_skills" className="block text-xs font-bold text-navy-900 mb-1">
                Skills You Want to Develop
              </label>
              <input
                id="cg_skills"
                type="text"
                value={prefs.skills_to_develop}
                onChange={(e) => setPrefs((p) => ({ ...p, skills_to_develop: e.target.value }))}
                placeholder="e.g., Python, Public Speaking, Financial Modeling"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-navy-900 mb-2">Preferred Domains</p>
            <div className="flex flex-wrap gap-2">
              {domains.map((d) => {
                const active = prefs.preferred_domains.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDomain(d.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all ${
                      active
                        ? "border-brand-purple bg-brand-purple text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-purple/50"
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Career Preferences
          </button>
        </form>
      </section>

      {/* Domain Selector + Detailed Guide */}
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 px-1">
            Explore Career Fields ({domains.length})
          </h2>
          {domains.map((d) => {
            const isSelected = activeDomain?.id === d.id;
            const isRec = recommendedSet.has(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDomainId(d.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition-all ${
                  isSelected
                    ? "border-brand-purple bg-gradient-to-r from-navy-900 to-brand-purple text-white shadow-sm"
                    : "border-slate-200 bg-white text-navy-900 hover:bg-slate-50"
                }`}
              >
                <span className="text-sm font-bold">{d.name}</span>
                {isRec && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? "bg-white/20 text-sky-200"
                        : "bg-purple-50 text-brand-purple border border-purple-200"
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    Match
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {activeDomain && (
          <section className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-extrabold text-navy-900">{activeDomain.name}</h2>
                {recommendedSet.has(activeDomain.id) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-brand-purple">
                    <Sparkles className="h-3.5 w-3.5" />
                    Matches Your Profile
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {activeDomain.overview}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-purple flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4" />
                  Course Options
                </h3>
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {activeDomain.courses.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                  <FileText className="h-4 w-4" />
                  Eligibility &amp; Entrance Exams
                </h3>
                <p className="text-xs text-slate-700">{activeDomain.eligibility}</p>
                <ul className="list-disc pl-4 text-xs font-semibold text-navy-900 space-y-1">
                  {activeDomain.entrance_exams.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-brand-purple" />
                  Career Paths &amp; Job Opportunities
                </h3>
                <ul className="list-disc pl-4 text-xs font-semibold text-navy-900 space-y-1">
                  {activeDomain.career_paths.map((cp) => (
                    <li key={cp}>{cp}</li>
                  ))}
                </ul>
                <p className="text-xs text-slate-600 pt-1">{activeDomain.job_opportunities}</p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                  <Award className="h-4 w-4" />
                  Colleges &amp; Scholarships
                </h3>
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {activeDomain.college_options.map((col) => (
                    <li key={col}>{col}</li>
                  ))}
                </ul>
                <p className="text-[11px] font-bold text-navy-900 pt-1">Scholarships:</p>
                <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1">
                  {activeDomain.scholarships.map((sc) => (
                    <li key={sc}>{sc}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
              <p className="text-xs font-bold text-navy-900 mb-2">Key Skills Required:</p>
              <div className="flex flex-wrap gap-2">
                {activeDomain.skills_required.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-full bg-white border border-indigo-200 px-3 py-1 text-xs font-semibold text-navy-900"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
