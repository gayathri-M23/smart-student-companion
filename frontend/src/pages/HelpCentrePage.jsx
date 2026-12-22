import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  LifeBuoy,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";
import { fetchHelpCentre, submitSupportTicket } from "../services/api";

export default function HelpCentrePage() {
  const [data, setData] = useState(null);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    category: "account",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadHelp = useCallback(async () => {
    try {
      const res = await fetchHelpCentre();
      setData(res);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHelp();
  }, [loadHelp]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.subject.trim().length < 4) {
      setError("Please enter a subject (at least 4 characters).");
      return;
    }
    if (form.message.trim().length < 12) {
      setError("Please describe your issue or question (at least 12 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitSupportTicket({
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSuccess(res.message);
      setForm({ category: "account", subject: "", message: "" });
      await loadHelp();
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
            Loading Help Centre...
          </span>
        </div>
      </div>
    );
  }

  const faqs = data?.faqs || [];
  const usageGuide = data?.usage_guide || [];
  const categories = data?.support_categories || [];
  const tickets = data?.tickets || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <section className="rounded-3xl bg-hero-gradient p-6 sm:p-8 text-white shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-sky-200 border border-white/15">
              <LifeBuoy className="h-3.5 w-3.5" />
              Help Centre &amp; Student Support
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              How Can We Help You Today?
            </h1>
            <p className="mt-1 text-sm text-slate-200 max-w-2xl">
              Find quick answers in our FAQs, learn how to use every feature, get academic help from the AI Study Assistant, or contact platform support.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/ai-assistant"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-purple to-brand-sky px-5 py-3 text-xs font-bold text-white shadow-glow hover:opacity-95"
            >
              <Bot className="h-4 w-4" />
              Open AI Study Assistant
            </Link>
            <Link
              to="/rules"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20"
            >
              <ShieldCheck className="h-4 w-4" />
              Rules &amp; Privacy
            </Link>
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

      {/* Website Usage Guide + Support Quick Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {usageGuide.map((item) => (
          <div
            key={item.step}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-2"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand-purple">
              <BookOpen className="h-3.5 w-3.5" />
              {item.step}
            </span>
            <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 6 cols: FAQs */}
        <section className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-brand-purple" />
            Frequently Asked Questions
          </h2>

          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-bold text-navy-900 hover:bg-slate-100/70"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-200/70 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right 6 cols: Contact Support Form + My Support Requests */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-navy-900">Contact Platform Support</h2>
            <p className="text-xs text-slate-600">
              Need help with your account, learning resources, or a technical issue? Send a message below.
            </p>

            <form onSubmit={handleSubmitTicket} className="space-y-3.5">
              <div>
                <label htmlFor="hc_cat" className="block text-xs font-bold text-navy-900 mb-1">
                  Support Category
                </label>
                <select
                  id="hc_cat"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hc_subj" className="block text-xs font-bold text-navy-900 mb-1">
                  Subject
                </label>
                <input
                  id="hc_subj"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Brief summary of your question or issue"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>

              <div>
                <label htmlFor="hc_msg" className="block text-xs font-bold text-navy-900 mb-1">
                  Message
                </label>
                <textarea
                  id="hc_msg"
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Describe how we can help you (min 12 characters)..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-purple outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Submit Support Request
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-navy-900">
              Your Support Requests ({tickets.length})
            </h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-slate-500">No support requests submitted yet.</p>
            ) : (
              <div className="space-y-2.5">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-navy-900">{t.subject}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          t.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-slate-600">{t.message}</p>
                    {t.admin_reply && (
                      <p className="mt-1.5 rounded-lg bg-white border border-emerald-200 p-2 text-emerald-900">
                        <strong>Support Reply:</strong> {t.admin_reply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
