import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Crown,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { EDUCATION_LEVEL_OPTIONS } from "../data/educationOptions";
import {
  completeStudyTask,
  createStudyTask,
  deleteStudyTask,
  fetchPlatformChallenges,
  fetchQuizQuestions,
  fetchQuizzes,
  fetchStudyTasks,
  reopenStudyTask,
  submitPlatformChallenge,
  submitQuizAnswers,
} from "../services/api";

const PRIORITY_STYLES = {
  high: "bg-red-50 text-red-700 border-red-200",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  low: "bg-sky-50 text-blue-700 border-sky-200",
};

export default function TasksTestsPage() {
  const { profile, loadProfile } = useAuth();
  const [activeTab, setActiveTab] = useState("tasks");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Tasks state
  const [tasks, setTasks] = useState([]);
  const [taskSummary, setTaskSummary] = useState({ pending_count: 0, completed_count: 0 });
  const [taskForm, setTaskForm] = useState({
    title: "",
    subject: "",
    description: "",
    due_date: "",
    priority: "medium",
  });
  const [addingTask, setAddingTask] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState(null);
  const [completionNote, setCompletionNote] = useState("");
  const [submittingCompletion, setSubmittingCompletion] = useState(false);

  // Challenges state
  const [challenges, setChallenges] = useState([]);
  const [challengeResponses, setChallengeResponses] = useState({});
  const [submittingChallengeId, setSubmittingChallengeId] = useState(null);

  // Quizzes state
  const [quizzes, setQuizzes] = useState([]);
  const [quizLevelFilter, setQuizLevelFilter] = useState("all");
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const loadTasks = useCallback(async () => {
    const res = await fetchStudyTasks();
    setTasks(res.tasks);
    setTaskSummary(res.summary);
  }, []);

  const loadChallenges = useCallback(async () => {
    const res = await fetchPlatformChallenges();
    setChallenges(res.challenges);
  }, []);

  const loadQuizzes = useCallback(async (level = quizLevelFilter) => {
    const params = level && level !== "all" ? { education_level: level } : {};
    const res = await fetchQuizzes(params);
    setQuizzes(res.quizzes);
  }, [quizLevelFilter]);

  useEffect(() => {
    Promise.all([loadTasks(), loadChallenges(), loadQuizzes("all")])
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [loadTasks, loadChallenges, loadQuizzes]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (taskForm.title.trim().length < 3) {
      setError("Task title must be at least 3 characters.");
      return;
    }
    setAddingTask(true);
    try {
      const res = await createStudyTask({
        title: taskForm.title.trim(),
        subject: taskForm.subject.trim(),
        description: taskForm.description.trim(),
        due_date: taskForm.due_date,
        priority: taskForm.priority,
      });
      setSuccess(res.message);
      setTaskForm({ title: "", subject: "", description: "", due_date: "", priority: "medium" });
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingTask(false);
    }
  };

  const handleCompleteTask = async (taskId) => {
    setError("");
    setSuccess("");
    if (completionNote.trim().length < 8) {
      setError("Please write at least 8 characters describing what you completed.");
      return;
    }
    setSubmittingCompletion(true);
    try {
      const res = await completeStudyTask(taskId, { completion_note: completionNote.trim() });
      setSuccess(res.message);
      setCompletingTaskId(null);
      setCompletionNote("");
      await Promise.all([loadTasks(), loadProfile()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingCompletion(false);
    }
  };

  const handleReopenTask = async (taskId) => {
    setError("");
    setSuccess("");
    try {
      const res = await reopenStudyTask(taskId);
      setSuccess(res.message);
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setError("");
    setSuccess("");
    try {
      await deleteStudyTask(taskId);
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitChallenge = async (challengeId) => {
    setError("");
    setSuccess("");
    const text = (challengeResponses[challengeId] || "").trim();
    if (text.length < 20) {
      setError("Please write at least 20 characters for your challenge response.");
      return;
    }
    setSubmittingChallengeId(challengeId);
    try {
      const res = await submitPlatformChallenge(challengeId, { submission_text: text });
      setSuccess(res.message);
      await Promise.all([loadChallenges(), loadProfile()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingChallengeId(null);
    }
  };

  const handleStartQuiz = async (quizId) => {
    setError("");
    setSuccess("");
    setQuizResult(null);
    setQuizAnswers({});
    setLoadingQuiz(true);
    try {
      const res = await fetchQuizQuestions(quizId);
      setActiveQuiz(res.quiz);
      setQuizQuestions(res.questions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingQuiz(false);
    }
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!activeQuiz) return;
    setError("");
    setSuccess("");

    if (Object.keys(quizAnswers).length < quizQuestions.length) {
      setError("Please select an answer for every question before submitting.");
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await submitQuizAnswers(activeQuiz.id, quizAnswers);
      setQuizResult(res);
      setSuccess(res.message);
      await Promise.all([loadQuizzes(quizLevelFilter), loadProfile()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingQuiz(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading tasks, challenges, and chapter tests...
          </span>
        </div>
      </div>
    );
  }

  const pendingTasks = tasks.filter((t) => t.status === "pending");
  const completedTasks = tasks.filter((t) => t.status === "completed");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <CheckSquare className="h-3.5 w-3.5" />
              Daily Tasks, Challenges &amp; Validated Tests
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Plan Your Study &amp; Test Your Knowledge
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Complete verified study tasks (+10 pts), chapter mini tests (+20 pass / +30 perfect), and weekly challenges (+50 pts).
            </p>
          </div>
          <div className="flex gap-3 text-center">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5">
              <p className="text-[11px] text-sky-200">Pending</p>
              <p className="text-xl font-extrabold text-white">{taskSummary.pending_count}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5">
              <p className="text-[11px] text-sky-200">Completed</p>
              <p className="text-xl font-extrabold text-emerald-300">
                {taskSummary.completed_count}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5">
              <p className="text-[11px] text-sky-200">Points</p>
              <p className="text-xl font-extrabold text-amber-300">
                {profile?.total_points ?? 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tab Switcher */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm max-w-2xl">
        {[
          { id: "tasks", label: "Daily Tasks" },
          { id: "quizzes", label: "Chapter Tests" },
          { id: "challenges", label: "Challenges" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setError("");
            }}
            className={`rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all ${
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

      {/* TAB 1: DAILY STUDY TASKS */}
      {activeTab === "tasks" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Add Task Form */}
          <section className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm h-fit space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Add a Study Task</h2>
            <form onSubmit={handleAddTask} className="space-y-3.5">
              <div>
                <label htmlFor="task_title" className="block text-xs font-bold text-navy-900 mb-1">
                  Task Title
                </label>
                <input
                  id="task_title"
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Revise Newton's Laws Chapter 3"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task_subject" className="block text-xs font-bold text-navy-900 mb-1">
                    Subject
                  </label>
                  <input
                    id="task_subject"
                    type="text"
                    value={taskForm.subject}
                    onChange={(e) => setTaskForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="e.g., Physics"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="task_priority" className="block text-xs font-bold text-navy-900 mb-1">
                    Priority
                  </label>
                  <select
                    id="task_priority"
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="task_due" className="block text-xs font-bold text-navy-900 mb-1">
                  Deadline (Optional)
                </label>
                <input
                  id="task_due"
                  type="date"
                  value={taskForm.due_date}
                  onChange={(e) => setTaskForm((p) => ({ ...p, due_date: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>

              <div>
                <label htmlFor="task_desc" className="block text-xs font-bold text-navy-900 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  id="task_desc"
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Pages or exercises to cover..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={addingTask}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
              >
                {addingTask ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Study Task
              </button>
            </form>
          </section>

          {/* Pending & Completed Task Lists */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-navy-900">
                Pending Tasks ({pendingTasks.length})
              </h2>
              {pendingTasks.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  No pending tasks! Add a study goal on the left to start tracking.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-navy-900">{task.title}</h3>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium
                              }`}
                            >
                              {task.priority}
                            </span>
                            {task.subject && (
                              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-purple">
                                {task.subject}
                              </span>
                            )}
                          </div>
                          {task.description && (
                            <p className="text-xs text-slate-600">{task.description}</p>
                          )}
                          {task.due_date && (
                            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                              <Calendar className="h-3 w-3" />
                              Due: {task.due_date}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setCompletingTaskId(
                                completingTaskId === task.id ? null : task.id
                              );
                              setCompletionNote("");
                            }}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="rounded-xl p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Delete ${task.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {completingTaskId === task.id && (
                        <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2">
                          <label className="block text-xs font-semibold text-navy-900">
                            Verify completion (required to earn +10 points):
                          </label>
                          <input
                            type="text"
                            value={completionNote}
                            onChange={(e) => setCompletionNote(e.target.value)}
                            placeholder="What did you finish or learn? (min 8 chars)"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setCompletingTaskId(null)}
                              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={submittingCompletion}
                              onClick={() => handleCompleteTask(task.id)}
                              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              {submittingCompletion ? "Saving..." : "Confirm & Earn Points"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Completed Tasks */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-navy-900">
                Completed Tasks ({completedTasks.length})
              </h2>
              {completedTasks.length === 0 ? (
                <p className="text-sm text-slate-500">No completed tasks yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {completedTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-navy-900 line-through decoration-emerald-500">
                          {task.title}
                        </p>
                        {task.completion_note && (
                          <p className="text-xs text-slate-600 mt-0.5">
                            Note: {task.completion_note}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          +{task.points_awarded} pts
                        </span>
                        <button
                          type="button"
                          onClick={() => handleReopenTask(task.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-navy-900"
                          title="Move back to pending"
                          aria-label={`Reopen ${task.title}`}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: CHAPTER-WISE TESTS */}
      {activeTab === "quizzes" && (
        <div className="space-y-6">
          {activeQuiz ? (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                    {activeQuiz.class_label} • {activeQuiz.subject}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
                    {activeQuiz.title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {activeQuiz.chapter} • Pass mark: {activeQuiz.pass_percentage}% (+20 pass, +30 perfect score)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveQuiz(null);
                    setQuizResult(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-navy-900 hover:bg-slate-50"
                >
                  &larr; All Tests
                </button>
              </div>

              {quizResult ? (
                <div className="space-y-5">
                  <div
                    className={`rounded-2xl border p-5 ${
                      quizResult.passed
                        ? "border-emerald-200 bg-emerald-50/70"
                        : "border-amber-200 bg-amber-50/70"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-extrabold text-navy-900">
                          Score: {quizResult.score}/{quizResult.total_questions} ({quizResult.percentage}%)
                        </p>
                        <p className="text-sm text-slate-700 mt-0.5">{quizResult.message}</p>
                      </div>
                      {quizResult.percentage === 100 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1 text-xs font-extrabold text-navy-950">
                          <Crown className="h-4 w-4" />
                          Perfect Score!
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {quizResult.review.map((item, idx) => (
                      <div
                        key={item.question_id}
                        className={`rounded-2xl border p-4 ${
                          item.is_correct
                            ? "border-emerald-200 bg-emerald-50/30"
                            : "border-red-200 bg-red-50/30"
                        }`}
                      >
                        <p className="text-sm font-bold text-navy-900">
                          {idx + 1}. {item.question_text}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-700">
                          Your answer:{" "}
                          <strong className={item.is_correct ? "text-emerald-700" : "text-red-700"}>
                            {item.options[item.selected_option]}
                          </strong>
                          {!item.is_correct && (
                            <>
                              {" "}
                              • Correct answer:{" "}
                              <strong className="text-emerald-700">
                                {item.options[item.correct_option]}
                              </strong>
                            </>
                          )}
                        </p>
                        {item.explanation && (
                          <p className="mt-1.5 text-xs text-slate-600">{item.explanation}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleStartQuiz(activeQuiz.id)}
                      className="rounded-2xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800"
                    >
                      Retake for Practice
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuiz(null);
                        setQuizResult(null);
                      }}
                      className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-navy-900 hover:bg-slate-50"
                    >
                      Back to Chapter Tests
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitQuiz} className="space-y-5">
                  {quizQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-3"
                    >
                      <p className="text-sm font-bold text-navy-900">
                        {idx + 1}. {q.question_text}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = quizAnswers[q.id] === optIdx;
                          return (
                            <label
                              key={optIdx}
                              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-all ${
                                selected
                                  ? "border-brand-purple bg-purple-50 font-semibold text-navy-900"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q-${q.id}`}
                                checked={selected}
                                onChange={() =>
                                  setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                }
                                className="text-brand-purple focus:ring-brand-purple"
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <button
                    type="submit"
                    disabled={submittingQuiz}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
                  >
                    {submittingQuiz ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Checking Answers...
                      </>
                    ) : (
                      <>
                        <BookOpenCheck className="h-4 w-4" />
                        Submit &amp; Verify Answers
                      </>
                    )}
                  </button>
                </form>
              )}
            </section>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-navy-900">
                  Available Chapter-Wise Tests
                </h2>
                <select
                  value={quizLevelFilter}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuizLevelFilter(next);
                    loadQuizzes(next);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-navy-900 focus:border-brand-purple outline-none"
                  aria-label="Filter tests by education level"
                >
                  <option value="all">All Education Levels</option>
                  {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {loadingQuiz ? (
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-purple" />
                  Loading test questions...
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {quizzes.map((q) => (
                    <article
                      key={q.id}
                      className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-purple-50 px-3 py-1 text-[11px] font-bold text-brand-purple">
                            {q.class_label}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {q.question_count} Questions
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold text-navy-900">{q.title}</h3>
                        <p className="text-xs font-semibold text-blue-700 mt-0.5">
                          {q.subject} • {q.chapter}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {q.description}
                        </p>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">
                            Best:{" "}
                            <strong className="text-navy-900">
                              {q.best_percentage !== null ? `${q.best_percentage}%` : "Not attempted"}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                            <Trophy className="h-3.5 w-3.5" />
                            Up to 30 pts
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartQuiz(q.id)}
                          className="w-full rounded-xl bg-navy-900 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
                        >
                          {q.attempt_count > 0 ? "Retake Chapter Test" : "Start Chapter Test"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: PLATFORM CHALLENGES */}
      {activeTab === "challenges" && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {challenges.map((ch) => (
            <article
              key={ch.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-extrabold text-amber-700">
                    <Zap className="h-3.5 w-3.5" />
                    +{ch.points} pts
                  </span>
                  <span className="text-[11px] font-bold uppercase text-brand-purple">
                    {ch.challenge_type}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-navy-900">{ch.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {ch.description}
                </p>
              </div>

              {ch.completed ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs space-y-1">
                  <p className="font-bold text-emerald-800 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" />
                    Completed (+{ch.points} pts)
                  </p>
                  <p className="text-slate-700">{ch.submission_text}</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={challengeResponses[ch.id] || ""}
                    onChange={(e) =>
                      setChallengeResponses((prev) => ({
                        ...prev,
                        [ch.id]: e.target.value,
                      }))
                    }
                    placeholder="Write your genuine challenge response (min 20 characters)..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
                  />
                  <button
                    type="button"
                    disabled={submittingChallengeId === ch.id}
                    onClick={() => handleSubmitChallenge(ch.id)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 to-brand-purple py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                  >
                    {submittingChallengeId === ch.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Submit Challenge
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
