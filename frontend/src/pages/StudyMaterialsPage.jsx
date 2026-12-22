import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Filter,
  Loader2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { EDUCATION_LEVEL_OPTIONS } from "../data/educationOptions";
import { fetchStudyMaterials, toggleMaterialStudied } from "../services/api";

const MATERIAL_TYPES = [
  { value: "all", label: "All Types" },
  { value: "notes", label: "Subject Notes" },
  { value: "textbook", label: "Textbooks" },
  { value: "reference", label: "Reference Guides" },
  { value: "sample_paper", label: "Sample Papers" },
  { value: "previous_paper", label: "Previous-Year Papers" },
  { value: "important_questions", label: "Important Questions" },
  { value: "worksheet", label: "Practice Worksheets" },
  { value: "revision", label: "Revision Materials" },
];

const TYPE_LABELS = Object.fromEntries(
  MATERIAL_TYPES.map((item) => [item.value, item.label])
);

export default function StudyMaterialsPage() {
  const { profile } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [availableFilters, setAvailableFilters] = useState({ subjects: [], languages: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState(null);

  const [filters, setFilters] = useState({
    education_level: "all",
    subject: "all",
    material_type: "all",
    language: "all",
    q: "",
  });

  const loadMaterials = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const cleanParams = {};
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v && v !== "all") cleanParams[k] = v;
      });
      const res = await fetchStudyMaterials(cleanParams);
      setMaterials(res.materials);
      setAvailableFilters(res.filters || { subjects: [], languages: [] });
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials(filters);
  }, [filters, loadMaterials]);

  const handleToggleStudied = async (materialId) => {
    try {
      const res = await toggleMaterialStudied(materialId);
      setMaterials((prev) =>
        prev.map((m) => (m.id === materialId ? { ...m, studied: res.studied } : m))
      );
      if (selectedMaterial?.id === materialId) {
        setSelectedMaterial((prev) => (prev ? { ...prev, studied: res.studied } : null));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <BookOpen className="h-3.5 w-3.5" />
              Organized Study Materials Library
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Notes, Textbooks, Worksheets &amp; Sample Papers
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Organized by education level, class, subject, chapter, and language—paired with chapter mock tests.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile?.education_level && (
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    education_level:
                      prev.education_level === profile.education_level
                        ? "all"
                        : profile.education_level,
                  }))
                }
                className="rounded-2xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
              >
                {filters.education_level === profile.education_level
                  ? "Show All Levels"
                  : `Filter: My Group (${profile.learning_group})`}
              </button>
            )}
            <Link
              to="/tasks-tests"
              className="rounded-2xl bg-gradient-to-r from-brand-purple to-brand-sky px-4 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95"
            >
              Take Mock Tests &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Filter className="h-4 w-4 text-brand-purple" />
          Filter Resources
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Search topic or chapter..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm text-navy-900 focus:border-brand-purple outline-none"
            />
          </div>

          <select
            value={filters.education_level}
            onChange={(e) => setFilters((p) => ({ ...p, education_level: e.target.value }))}
            aria-label="Filter by education level"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
          >
            <option value="all">All Education Levels</option>
            {EDUCATION_LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={filters.subject}
            onChange={(e) => setFilters((p) => ({ ...p, subject: e.target.value }))}
            aria-label="Filter by subject"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
          >
            <option value="all">All Subjects</option>
            {availableFilters.subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            value={filters.material_type}
            onChange={(e) => setFilters((p) => ({ ...p, material_type: e.target.value }))}
            aria-label="Filter by material type"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
          >
            {MATERIAL_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={filters.language}
            onChange={(e) => setFilters((p) => ({ ...p, language: e.target.value }))}
            aria-label="Filter by language"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
          >
            <option value="all">All Languages</option>
            {availableFilters.languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Materials Grid */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
            <span className="text-sm font-semibold text-navy-900">Loading study materials...</span>
          </div>
        </div>
      ) : materials.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-base font-bold text-navy-900">No matching study materials found</p>
          <p className="text-sm text-slate-600">
            Try clearing one of the filters to explore all available notes, worksheets, and sample papers.
          </p>
          <button
            type="button"
            onClick={() =>
              setFilters({
                education_level: "all",
                subject: "all",
                material_type: "all",
                language: "all",
                q: "",
              })
            }
            className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {materials.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:shadow-card"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-[11px] font-bold text-brand-purple">
                    {TYPE_LABELS[item.material_type] || item.material_type}
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                    {item.language}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-bold text-navy-900">{item.title}</h2>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {item.class_label} • {item.subject} • {item.chapter}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {item.summary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedMaterial(item)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Read Material
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleStudied(item.id)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    item.studied
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {item.studied ? "Studied" : "Mark Studied"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Reader Modal */}
      {selectedMaterial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="material-modal-title"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-purple-50 px-3 py-0.5 text-[11px] font-bold text-brand-purple">
                    {TYPE_LABELS[selectedMaterial.material_type] || selectedMaterial.material_type}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {selectedMaterial.class_label} • {selectedMaterial.subject}
                  </span>
                </div>
                <h2
                  id="material-modal-title"
                  className="mt-2 text-xl font-extrabold text-navy-900"
                >
                  {selectedMaterial.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedMaterial.chapter} • Language: {selectedMaterial.language}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMaterial(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
                aria-label="Close material reader"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-line font-sans border border-slate-200/80">
              {selectedMaterial.content_body}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-brand-purple" />
                {selectedMaterial.source_note || "Curated Educational Material"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleStudied(selectedMaterial.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold ${
                    selectedMaterial.studied
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-navy-900 hover:bg-slate-50"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {selectedMaterial.studied ? "Marked as Studied" : "Mark as Studied"}
                </button>
                <Link
                  to="/tasks-tests"
                  className="rounded-xl bg-brand-purple px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  Practice Tests
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
