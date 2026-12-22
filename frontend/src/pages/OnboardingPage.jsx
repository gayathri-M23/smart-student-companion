import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import StudentProfileForm from "../components/StudentProfileForm";
import { useAuth } from "../context/AuthContext";

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user, completeOnboarding } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  if (user?.onboarding_completed) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleOnboardingSubmit = async (payload) => {
    setServerError("");
    setSubmitting(true);
    try {
      await completeOnboarding(payload);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setServerError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-soft-surface py-10 sm:py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-card">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-100 pb-6">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 via-brand-purple to-brand-sky text-white shadow-glow">
              <Sparkles className="h-7 w-7" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                Student Onboarding
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
                Welcome, {user?.full_name || "Learner"}!
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Tell us a little about your current stage and interests so we can assign your learning group and personalize your study companion.
              </p>
            </div>
          </div>

          <StudentProfileForm
            initialValues={{ full_name: user?.full_name || "" }}
            mode="onboarding"
            onSubmit={handleOnboardingSubmit}
            submitting={submitting}
            serverError={serverError}
          />
        </div>
      </div>
    </div>
  );
}
