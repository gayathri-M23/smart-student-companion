import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { LANGUAGE_OPTIONS } from "../data/educationOptions";
import {
  deleteAiSession,
  fetchAiSessionDetail,
  fetchAiSessions,
  fetchAiStatus,
  sendAiChatMessage,
} from "../services/api";

const DEFAULT_MODES = [
  { key: "ask", label: "Ask Academic Doubt" },
  { key: "simple_explain", label: "Simple Explanation" },
  { key: "notes", label: "Generate Notes" },
  { key: "summary", label: "Chapter Summary" },
  { key: "practice_questions", label: "Practice Questions" },
  { key: "quiz_gen", label: "Quiz Generator" },
  { key: "step_by_step", label: "Step-by-Step Solver" },
  { key: "study_plan", label: "Study Plan" },
];

export default function AIAssistantPage() {
  const { user, profile } = useAuth();
  const [aiStatus, setAiStatus] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Context & composer state
  const [classLevel, setClassLevel] = useState(profile?.current_class_or_year || "");
  const [subject, setSubject] = useState("");
  const [lesson, setLesson] = useState("");
  const [language, setLanguage] = useState(profile?.preferred_language || "English");
  const [mode, setMode] = useState("ask");
  const [promptInput, setPromptInput] = useState("");

  const messagesEndRef = useRef(null);

  const loadInitial = useCallback(async () => {
    try {
      const [statusRes, sessRes] = await Promise.all([
        fetchAiStatus(),
        fetchAiSessions(),
      ]);
      setAiStatus(statusRes);
      setSessions(sessRes.sessions || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingInit(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectSession = async (sessionId) => {
    setActiveSessionId(sessionId);
    setLoadingMessages(true);
    setError("");
    try {
      const res = await fetchAiSessionDetail(sessionId);
      setMessages(res.messages || []);
      if (res.session) {
        if (res.session.class_level) setClassLevel(res.session.class_level);
        if (res.session.subject) setSubject(res.session.subject);
        setLesson(res.session.lesson || "");
        if (res.session.language) setLanguage(res.session.language);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError("");
  };

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation();
    try {
      await deleteAiSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRecheckStatus = async () => {
    setError("");
    try {
      const statusRes = await fetchAiStatus();
      setAiStatus(statusRes);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed || sending) return;

    if (!aiStatus?.configured) {
      setError(
        "AI API configuration is required on the server before sending questions. See the setup instructions above."
      );
      return;
    }

    setError("");
    setSending(true);
    try {
      const res = await sendAiChatMessage({
        session_id: activeSessionId,
        message: trimmed,
        class_level: classLevel.trim(),
        subject: subject.trim() || "General Studies",
        lesson: lesson.trim(),
        language,
        mode,
      });

      setPromptInput("");
      setActiveSessionId(res.session.id);
      setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== res.session.id);
        return [res.session, ...filtered];
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-brand-purple" />
          <span className="text-sm font-semibold text-navy-900">
            Loading your private AI Study Assistant...
          </span>
        </div>
      </div>
    );
  }

  const modes = aiStatus?.modes || DEFAULT_MODES;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Header + Live API Status */}
      <section className="rounded-3xl bg-hero-gradient p-6 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
                <Bot className="h-3.5 w-3.5" />
                AI Study Assistant
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-200 border border-emerald-400/30">
                <Lock className="h-3 w-3" />
                Private to @{user?.username}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Your Personal Academic Companion
            </h1>
            <p className="text-sm text-slate-200">
              Ask doubts, generate notes, chapter summaries, practice quizzes, and step-by-step solutions in your preferred language.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {aiStatus?.configured ? (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-100">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Connected: {aiStatus.provider} ({aiStatus.model})
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/20 px-4 py-2 text-xs font-bold text-amber-100">
                <AlertTriangle className="h-4 w-4 text-amber-300" />
                AI API Configuration Required
              </span>
            )}
            <button
              type="button"
              onClick={handleRecheckStatus}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-check
            </button>
          </div>
        </div>
      </section>

      {/* Honest Unconfigured Notice */}
      {!aiStatus?.configured && (
        <section
          role="status"
          className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-navy-900 space-y-2"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="font-bold">
                Live AI API is not configured on the backend yet.
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                To keep API keys secure, Smart Student Companion never stores keys in frontend code and never generates fake AI replies. To enable real AI tutoring:
              </p>
              <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-1">
                <li>
                  Copy <code>backend/.env.example</code> to <code>backend/.env</code>.
                </li>
                <li>
                  Add your server-side <code>GEMINI_API_KEY</code> (or <code>OPENAI_API_KEY</code>).
                </li>
                <li>
                  Restart the Flask backend and click <strong>Re-check</strong> above.
                </li>
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* Main Chat Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 3 cols: Private Chat History */}
        <aside className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col space-y-4">
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 to-brand-purple px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Study Chat
          </button>

          <div className="space-y-1.5">
            <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Your Private History ({sessions.length})
            </p>
            {sessions.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                No saved study chats yet. Start a conversation on the right once an AI API key is configured.
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                {sessions.map((sess) => (
                  <li key={sess.id}>
                    <div
                      onClick={() => handleSelectSession(sess.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") handleSelectSession(sess.id);
                      }}
                      className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs cursor-pointer transition-all ${
                        activeSessionId === sess.id
                          ? "border-brand-purple bg-purple-50 text-navy-900 font-bold"
                          : "border-slate-100 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate">{sess.title}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {sess.language} • {sess.subject || "General"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSession(e, sess.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 shrink-0"
                        aria-label={`Delete chat ${sess.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* Right 9 cols: Context Bar + Chat Thread + Composer */}
        <section className="lg:col-span-9 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm flex flex-col space-y-4">
          {/* Context Selectors: Class, Subject, Lesson, Language */}
          <div className="grid gap-3 sm:grid-cols-4 border-b border-slate-100 pb-4">
            <div>
              <label htmlFor="ai_class" className="block text-[11px] font-bold text-slate-500 mb-1">
                Class / Year
              </label>
              <input
                id="ai_class"
                type="text"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                placeholder="e.g., Grade 10"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>
            <div>
              <label htmlFor="ai_subject" className="block text-[11px] font-bold text-slate-500 mb-1">
                Subject
              </label>
              <input
                id="ai_subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Physics, Math"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>
            <div>
              <label htmlFor="ai_lesson" className="block text-[11px] font-bold text-slate-500 mb-1">
                Lesson / Chapter
              </label>
              <input
                id="ai_lesson"
                type="text"
                value={lesson}
                onChange={(e) => setLesson(e.target.value)}
                placeholder="e.g., Laws of Motion"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
              />
            </div>
            <div>
              <label htmlFor="ai_lang" className="block text-[11px] font-bold text-slate-500 mb-1">
                Response Language
              </label>
              <select
                id="ai_lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900 focus:border-brand-purple outline-none"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Study Mode Pills */}
          <div className="flex flex-wrap gap-1.5">
            {modes.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all border ${
                  mode === m.key
                    ? "border-brand-purple bg-brand-purple text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-purple/50"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Messages Viewport */}
          <div className="min-h-[300px] max-h-[430px] overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-4">
            {loadingMessages ? (
              <div className="flex h-48 items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-brand-purple" />
                Loading chat messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-10 space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-brand-purple">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div className="max-w-md space-y-1">
                  <p className="text-sm font-bold text-navy-900">
                    Start a Private Study Session
                  </p>
                  <p className="text-xs text-slate-600">
                    Pick your class, subject, lesson, and study mode above—then ask any academic question, request notes, or generate a practice quiz.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-brand-purple text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-navy-900 text-white"
                        : "border border-slate-200 bg-white text-navy-900 shadow-sm"
                    }`}
                  >
                    {msg.content}
                    {msg.role === "assistant" && msg.model && (
                      <p className="mt-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-400">
                        {msg.provider} • {msg.model}
                      </p>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-navy-900">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {/* Prompt Input */}
          <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2.5">
            <textarea
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder={
                aiStatus?.configured
                  ? "Ask an academic question, request chapter notes, or paste a problem..."
                  : "Configure GEMINI_API_KEY or OPENAI_API_KEY in backend/.env to enable AI responses..."
              }
              className="flex-1 rounded-2xl border border-slate-300 px-4 py-2.5 text-sm text-navy-900 focus:border-brand-purple focus:ring-2 focus:ring-purple-100 outline-none resize-none"
            />
            <button
              type="submit"
              disabled={sending || !promptInput.trim() || !aiStatus?.configured}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-50"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Thinking...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Send
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
