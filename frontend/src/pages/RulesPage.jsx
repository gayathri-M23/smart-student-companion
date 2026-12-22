import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ShieldCheck, CheckCircle2, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { PLATFORM_RULES, PLATFORM_BRAND } from "../data/platformContent";
import { useAuth } from "../context/AuthContext";

export default function RulesPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, acceptRules } = useAuth();

  const [agreed, setAgreed] = useState(
    () =>
      Boolean(user?.rules_accepted) ||
      sessionStorage.getItem("ssc_rules_accepted") === "true"
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.rules_accepted) {
      setAgreed(true);
    }
  }, [user]);

  const handleAcceptAndContinue = async () => {
    if (!agreed) {
      setError("Please confirm that you have read and agree to the platform rules before continuing.");
      return;
    }
    setError("");
    sessionStorage.setItem("ssc_rules_accepted", "true");

    if (!isAuthenticated) {
      navigate("/register", { state: { rulesAccepted: true } });
      return;
    }

    setSubmitting(true);
    try {
      const updatedUser = await acceptRules();
      navigate(updatedUser.onboarding_completed ? "/dashboard" : "/onboarding", {
        replace: true,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-soft-surface py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-100 pb-6">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-brand-purple text-white shadow-glow">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                {PLATFORM_BRAND.name}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
                Platform Rules &amp; Guidelines
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Please review these 9 guidelines carefully. They keep our learning community safe, honest, and supportive for every student.
              </p>
            </div>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-1">
            {PLATFORM_RULES.map((rule) => (
              <li
                key={rule.number}
                className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:bg-indigo-50/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-extrabold text-white">
                  {rule.number}
                </span>
                <div>
                  <h2 className="text-base font-bold text-navy-900">{rule.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {rule.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  if (e.target.checked) setError("");
                }}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-purple focus:ring-brand-purple"
              />
              <span className="text-sm font-medium text-navy-900">
                I have read and agree to follow all 9 Smart Student Companion rules and privacy guidelines.
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 border border-red-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <Link
                to="/"
                className="text-sm font-semibold text-slate-600 hover:text-navy-900"
              >
                &larr; Back to Welcome Page
              </Link>
              <button
                type="button"
                disabled={submitting}
                onClick={handleAcceptAndContinue}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Accept and Continue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
