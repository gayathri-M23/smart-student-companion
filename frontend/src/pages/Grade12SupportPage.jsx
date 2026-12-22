import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  Building2,
  Calculator,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  Info,
  Loader2,
  Save,
  Scale,
} from "lucide-react";
import { fetchGrade12Support, saveGrade12Support } from "../services/api";

const DOMAIN_CHOICES = [
  { id: "engineering", label: "Engineering" },
  { id: "medical", label: "Medical & Allied Health" },
  { id: "arts_science", label: "Arts, Science & Commerce" },
  { id: "law", label: "Law" },
];

export default function Grade12SupportPage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    results_released: false,
    stream: "science_pcm",
    math_mark: "",
    physics_mark: "",
    chemistry_mark: "",
    biology_mark: "",
    extra_subject_mark: "",
    total_percentage: "",
    preferred_courses: "",
    preferred_domains: ["engineering"],
  });
  const [compareIds, setCompareIds] = useState(["govt_eng_tier1", "nit_iiit_central"]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      const res = await fetchGrade12Support();
      setData(res);
      const g12 = res.grade12_profile;
      setForm({
        results_released: Boolean(g12.results_released),
        stream: g12.stream || "science_pcm",
        math_mark: g12.math_mark ?? "",
        physics_mark: g12.physics_mark ?? "",
        chemistry_mark: g12.chemistry_mark ?? "",
        biology_mark: g12.biology_mark ?? "",
        extra_subject_mark: g12.extra_subject_mark ?? "",
        total_percentage: g12.total_percentage ?? "",
        preferred_courses: g12.preferred_courses || "",
        preferred_domains: g12.preferred_domains || ["engineering"],
      });
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleDomain = (id) => {
    setForm((prev) => {
      const exists = prev.preferred_domains.includes(id);
      return {
        ...prev,
        preferred_domains: exists
          ? prev.preferred_domains.filter((x) => x !== id)
          : [...prev.preferred_domains, id],
      };
    });
  };

  const toggleCompare = (collegeId) => {
    setCompareIds((prev) => {
      if (prev.includes(collegeId)) {
        return prev.filter((id) => id !== collegeId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), collegeId];
      }
      return [...prev, collegeId];
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await saveGrade12Support(form);
      setData(res);
      setSuccess(res.message);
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
            Loading Grade 12 admission &amp; counselling support...
          </span>
        </div>
      </div>
    );
  }

  const estimates = data?.estimates || {};
  const guidance = data?.guidance || {};
  const allColleges = data?.all_colleges || [];
  const comparedColleges = allColleges.filter((c) => compareIds.includes(c.id));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header + Encouraging Message */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
          <GraduationCap className="h-3.5 w-3.5" />
          Grade 12 Student Support &amp; Admissions Guide
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          Marks, Cut-Off Estimates &amp; Admission Planning
        </h1>
        <div className="rounded-2xl border border-sky-300/30 bg-white/10 p-4 flex items-start gap-3">
          <HeartHandshake className="h-5 w-5 text-sky-300 shrink-0 mt-0.5" />
          <p className="text-sm font-medium text-sky-50 italic">
            &ldquo;{data?.encouragement}&rdquo;
          </p>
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
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Results & Marks Form + Cut-off Estimate */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-navy-900">
            1. Board Exam Results &amp; Preferred Courses
          </h2>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <p className="text-xs font-bold text-navy-900 mb-2">
                Have your Grade 12 board examination results been released?
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, results_released: true }))}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                    form.results_released
                      ? "border-brand-purple bg-brand-purple text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  Yes, Released
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, results_released: false }))}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                    !form.results_released
                      ? "border-navy-900 bg-navy-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  Not Yet Released
                </button>
              </div>
            </div>

            {form.results_released && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
                <p className="text-xs font-bold text-navy-900">
                  Enter Your Subject Marks (out of 100 each)
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Mathematics
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.math_mark}
                      onChange={(e) => setForm((p) => ({ ...p, math_mark: e.target.value }))}
                      placeholder="0–100"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Physics
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.physics_mark}
                      onChange={(e) => setForm((p) => ({ ...p, physics_mark: e.target.value }))}
                      placeholder="0–100"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Chemistry
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.chemistry_mark}
                      onChange={(e) => setForm((p) => ({ ...p, chemistry_mark: e.target.value }))}
                      placeholder="0–100"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Biology (if PCB)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.biology_mark}
                      onChange={(e) => setForm((p) => ({ ...p, biology_mark: e.target.value }))}
                      placeholder="0–100"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Commerce / CS / Extra
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.extra_subject_mark}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, extra_subject_mark: e.target.value }))
                      }
                      placeholder="0–100"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Overall Aggregate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={form.total_percentage}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, total_percentage: e.target.value }))
                      }
                      placeholder="e.g., 88.5"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="g12_courses" className="block text-xs font-bold text-navy-900 mb-1">
                Preferred Courses
              </label>
              <input
                id="g12_courses"
                type="text"
                value={form.preferred_courses}
                onChange={(e) => setForm((p) => ({ ...p, preferred_courses: e.target.value }))}
                placeholder="e.g., B.E. Computer Science, B.Sc. Data Science, B.Com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>

            <div>
              <p className="text-xs font-bold text-navy-900 mb-2">Preferred Domains</p>
              <div className="flex flex-wrap gap-2">
                {DOMAIN_CHOICES.map((d) => {
                  const active = form.preferred_domains.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => toggleDomain(d.id)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? "border-brand-purple bg-brand-purple text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {d.label}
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
              Save &amp; Calculate Estimates
            </button>
          </form>
        </section>

        {/* Estimated Cut-off & Disclaimer */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
            <Calculator className="h-5 w-5 text-brand-purple" />
            Estimated Cut-Off Understanding
          </h2>

          {!form.results_released ? (
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs leading-relaxed text-navy-900">
              Your results are not out yet—this is the perfect time to shortlist preferred courses, check entrance exam dates, and join the <strong>Vacation Learning Group</strong> to build coding and communication skills while waiting!
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Estimated Engineering Cut-Off (Math + (Phy + Chem) / 2)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">
                  {estimates.engineering_cutoff_200 !== null &&
                  estimates.engineering_cutoff_200 !== undefined
                    ? `${estimates.engineering_cutoff_200} / 200`
                    : "Enter Math, Physics & Chemistry"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Estimated PCB Average (for Allied Health / Science)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">
                  {estimates.medical_pcb_percentage !== null &&
                  estimates.medical_pcb_percentage !== undefined
                    ? `${estimates.medical_pcb_percentage}%`
                    : "Enter Physics, Chemistry & Biology"}
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-navy-900 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{guidance.disclaimer}</span>
          </div>
        </section>
      </div>

      {/* Suitable College Options & Comparison */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-brand-purple" />
              Suitable College Options &amp; Side-by-Side Comparison
            </h2>
            <p className="text-xs text-slate-600">
              Select up to 3 college categories below to compare admission modes, fee structures, and scholarships.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-brand-purple">
            <Scale className="h-3.5 w-3.5" />
            Comparing {comparedColleges.length}/3
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.suggested_colleges || allColleges).map((col) => {
            const selected = compareIds.includes(col.id);
            return (
              <div
                key={col.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 ${
                  selected ? "border-brand-purple bg-purple-50/40" : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div>
                  <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-navy-900">
                    {col.type}
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-navy-900">{col.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">{col.admission_mode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCompare(col.id)}
                  className={`w-full rounded-xl py-2 text-xs font-bold border transition-colors ${
                    selected
                      ? "border-brand-purple bg-brand-purple text-white"
                      : "border-slate-300 bg-white text-navy-900 hover:bg-slate-50"
                  }`}
                >
                  {selected ? "Selected for Comparison" : "Add to Compare"}
                </button>
              </div>
            );
          })}
        </div>

        {comparedColleges.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-navy-900">
                <tr>
                  <th className="p-3 font-bold">Criteria</th>
                  {comparedColleges.map((c) => (
                    <th key={c.id} className="p-3 font-bold">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-semibold text-slate-500">Institution Type</td>
                  {comparedColleges.map((c) => (
                    <td key={c.id} className="p-3 text-navy-900 font-medium">{c.type}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-500">Admission Process</td>
                  {comparedColleges.map((c) => (
                    <td key={c.id} className="p-3 text-slate-700">{c.admission_mode}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-500">Cut-Off / Eligibility Note</td>
                  {comparedColleges.map((c) => (
                    <td key={c.id} className="p-3 text-slate-700">{c.typical_cutoff_note}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-500">Fee Range</td>
                  {comparedColleges.map((c) => (
                    <td key={c.id} className="p-3 text-slate-700">{c.fee_range}</td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-500">Scholarships</td>
                  {comparedColleges.map((c) => (
                    <td key={c.id} className="p-3 text-slate-700">{c.scholarships}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Admission Procedures, Counselling, Govt vs Private, Scholarships */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-navy-900">
            Admission Procedures &amp; Counselling Guidance
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
            {(guidance.admission_procedures || []).map((item) => (
              <li key={item}>{item}</li>
            ))}
            {(guidance.counselling_guidance || []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
            <Award className="h-5 w-5 text-brand-purple" />
            Government vs Private &amp; Scholarships
          </h2>
          <div className="space-y-2 text-xs text-slate-700">
            <p>
              <strong className="text-navy-900">Government Admissions:</strong>{" "}
              {guidance.govt_vs_private?.government}
            </p>
            <p>
              <strong className="text-navy-900">Private Admissions:</strong>{" "}
              {guidance.govt_vs_private?.private}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-navy-900 mb-1">Key Scholarship Portals &amp; Schemes:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
              {(guidance.scholarships || []).map((sc) => (
                <li key={sc}>{sc}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
