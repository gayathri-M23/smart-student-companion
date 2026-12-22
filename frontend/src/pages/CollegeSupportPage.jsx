import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Code2,
  FileText,
  GraduationCap,
  Lightbulb,
  Loader2,
  MessageSquare,
  Plus,
  Rocket,
  Trash2,
} from "lucide-react";
import {
  addCollegeAssignment,
  deleteCollegeAssignment,
  fetchCollegeSupport,
  updateCollegeAssignment,
} from "../services/api";

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  in_progress: "bg-sky-50 text-blue-700 border-sky-200",
  submitted: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function CollegeSupportPage() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("semester");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    subject: "",
    title: "",
    due_date: "",
    notes: "",
  });
  const [adding, setAdding] = useState(false);

  const loadCollege = useCallback(async () => {
    try {
      const res = await fetchCollegeSupport();
      setData(res);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollege();
  }, [loadCollege]);

  const handleAddAssignment = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (form.subject.trim().length < 2 || form.title.trim().length < 3) {
      setError("Please enter both a subject and an assignment title.");
      return;
    }

    setAdding(true);
    try {
      const res = await addCollegeAssignment({
        subject: form.subject.trim(),
        title: form.title.trim(),
        due_date: form.due_date,
        notes: form.notes.trim(),
      });
      setSuccess(res.message);
      setForm({ subject: "", title: "", due_date: "", notes: "" });
      await loadCollege();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await updateCollegeAssignment(id, { status: nextStatus });
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id ? { ...a, status: nextStatus } : a
        ),
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteCollegeAssignment(id);
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.filter((a) => a.id !== id),
      }));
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
            Loading college workspace...
          </span>
        </div>
      </div>
    );
  }

  const academic = data?.academic_profile || {};
  const resources = data?.resources || {};
  const assignments = data?.assignments || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <GraduationCap className="h-3.5 w-3.5" />
              College Student Support &amp; Career Launchpad
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {academic.college_name || "College Learning Dashboard"}
            </h1>
            <p className="text-sm text-slate-200">
              {academic.degree ? `${academic.degree} • ` : ""}
              {academic.department ? `${academic.department} • ` : ""}
              {academic.academic_year || academic.learning_group}
              {academic.semester ? ` (${academic.semester})` : ""}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/study-materials"
              className="rounded-2xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
            >
              Subject Notes &amp; Resources
            </Link>
            <Link
              to="/profile"
              className="rounded-2xl bg-gradient-to-r from-brand-purple to-brand-sky px-4 py-2.5 text-xs font-bold text-white shadow-glow hover:opacity-95"
            >
              Update Semester / Subjects
            </Link>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm max-w-3xl">
        {[
          { id: "semester", label: "Semester & Assignments" },
          { id: "projects", label: "Projects & Coding" },
          { id: "placements", label: "Internships, Resume & Placements" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
              activeTab === tab.id
                ? "bg-gradient-to-r from-navy-900 to-brand-purple text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-navy-900"
            }`}
          >
            {tab.label}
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

      {/* TAB 1: SEMESTER & ASSIGNMENTS */}
      {activeTab === "semester" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Subjects + Add Assignment */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-brand-purple" />
                Current Semester Subjects
              </h2>
              {(academic.subjects || []).length === 0 ? (
                <p className="text-xs text-slate-600">
                  No college subjects listed yet. You can add your semester subjects anytime from{" "}
                  <Link to="/profile" className="font-bold text-brand-purple hover:underline">
                    My Profile
                  </Link>
                  .
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {academic.subjects.map((subj) => (
                    <span
                      key={subj}
                      className="rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-xs font-semibold text-brand-purple"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              )}
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  to="/study-materials"
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  Open Study Materials &rarr;
                </Link>
                <span className="text-slate-300">•</span>
                <Link
                  to="/ai-assistant"
                  className="text-xs font-bold text-brand-purple hover:underline"
                >
                  Ask AI Subject Doubts &rarr;
                </Link>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-brand-purple" />
                Add Assignment / Lab Record
              </h2>
              <form onSubmit={handleAddAssignment} className="space-y-3">
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Subject (e.g., DBMS, Operating Systems)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Assignment title"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Submission details or rubric notes (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
                <button
                  type="submit"
                  disabled={adding}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
                >
                  {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Add Assignment
                </button>
              </form>
            </section>
          </div>

          {/* Right: Assignment Tracker List */}
          <section className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900">
              Assignment Tracker ({assignments.length})
            </h2>
            {assignments.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
                No semester assignments tracked yet. Add upcoming assignments, lab records, or seminar deadlines on the left.
              </p>
            ) : (
              <div className="space-y-3">
                {assignments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-purple">
                          {a.subject}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            STATUS_STYLES[a.status] || STATUS_STYLES.pending
                          }`}
                        >
                          {a.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-navy-900">{a.title}</p>
                      {a.notes && <p className="text-xs text-slate-600">{a.notes}</p>}
                      {a.due_date && (
                        <p className="text-[11px] text-slate-500">Due: {a.due_date}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={a.status}
                        onChange={(e) => handleStatusChange(a.id, e.target.value)}
                        aria-label={`Update status for ${a.title}`}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 outline-none"
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="submitted">Submitted</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(a.id)}
                        className="rounded-xl p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Delete ${a.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PROJECTS & CODING PRACTICE */}
      {activeTab === "projects" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              Practical Project Ideas
            </h2>
            <div className="space-y-3">
              {(resources.project_ideas || []).map((proj) => (
                <div
                  key={proj.title}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-navy-900">{proj.title}</h3>
                    <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-purple">
                      {proj.level}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-blue-700">
                    {proj.domain} • Stack: {proj.stack}
                  </p>
                  <p className="text-xs text-slate-600">{proj.outcome}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <Code2 className="h-5 w-5 text-brand-purple" />
              8-Week Coding &amp; Problem-Solving Roadmap
            </h2>
            <div className="space-y-3">
              {(resources.coding_practice || []).map((step) => (
                <div
                  key={step.stage}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4 space-y-1"
                >
                  <span className="text-xs font-extrabold uppercase tracking-wider text-brand-purple">
                    {step.stage}
                  </span>
                  <h3 className="text-sm font-bold text-navy-900">{step.focus}</h3>
                  <p className="text-xs text-slate-600">{step.goal}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: INTERNSHIPS, RESUME, INTERVIEWS & PLACEMENTS */}
      {activeTab === "placements" && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-brand-purple" />
              Internship Readiness
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {(resources.internships || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              Resume Guidance
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {(resources.resume_guidance || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-brand-purple" />
              Interview Preparation
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {(resources.interview_prep || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Rocket className="h-4 w-4 text-emerald-600" />
              Placement &amp; Skill Roadmap
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {(resources.placement_prep || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
              {(resources.skills_development || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
