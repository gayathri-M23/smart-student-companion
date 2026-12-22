import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  User,
  AtSign,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { getPostAuthDestination, useAuth } from "../context/AuthContext";
import { checkUsernameAvailability } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export default function RegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, register } = useAuth();

  const rulesAccepted =
    Boolean(location.state?.rulesAccepted) ||
    sessionStorage.getItem("ssc_rules_accepted") === "true";

  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [usernameStatus, setUsernameStatus] = useState({ state: "idle", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const trimmedUsername = formData.username.trim();

  useEffect(() => {
    if (!trimmedUsername || !USERNAME_REGEX.test(trimmedUsername)) {
      setUsernameStatus({ state: "idle", message: "" });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ state: "checking", message: "Checking username availability..." });

    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(trimmedUsername);
        if (cancelled) return;
        setUsernameStatus({
          state: res.available ? "available" : "taken",
          message: res.message,
        });
      } catch {
        if (!cancelled) {
          setUsernameStatus({ state: "idle", message: "" });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedUsername]);

  if (isAuthenticated) {
    return <Navigate to={getPostAuthDestination(user)} replace />;
  }

  const strengthScore = getPasswordStrength(formData.password);
  const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong", "Very strong"];
  const strengthColors = [
    "bg-slate-200",
    "bg-red-500",
    "bg-amber-500",
    "bg-yellow-500",
    "bg-sky-500",
    "bg-emerald-500",
  ];

  const validate = () => {
    const nextErrors = {};

    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      nextErrors.fullName = "Please enter your full name (at least 2 characters).";
    }

    if (!trimmedUsername) {
      nextErrors.username = "A unique username is required.";
    } else if (!USERNAME_REGEX.test(trimmedUsername)) {
      nextErrors.username =
        "Username must be 3–24 characters using only letters, numbers, or underscores.";
    } else if (usernameStatus.state === "taken") {
      nextErrors.username = usernameStatus.message;
    }

    if (!formData.email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      nextErrors.password = "Password is required.";
    } else if (
      formData.password.length < 8 ||
      !/[A-Za-z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password)
    ) {
      nextErrors.password =
        "Password must be at least 8 characters and include both letters and numbers.";
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    setServerError("");
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await register({
        full_name: formData.fullName.trim(),
        username: trimmedUsername,
        email: formData.email.trim(),
        password: formData.password,
        confirm_password: formData.confirmPassword,
        rules_accepted: rulesAccepted,
      });
      navigate(getPostAuthDestination(data.user), { replace: true });
    } catch (err) {
      setServerError(err.message);
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors((prev) => ({
          ...prev,
          fullName: err.fieldErrors.full_name || prev.fullName,
          username: err.fieldErrors.username || prev.username,
          email: err.fieldErrors.email || prev.email,
          password: err.fieldErrors.password || prev.password,
          confirmPassword: err.fieldErrors.confirm_password || prev.confirmPassword,
        }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-soft-surface py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card lg:grid-cols-12">
          {/* Left branding & guidelines panel */}
          <div className="bg-hero-gradient p-8 text-white lg:col-span-5 flex flex-col justify-between">
            <div className="space-y-6">
              <BrandLogo dark showTagline to={null} />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                  Create Your Student Account
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-200">
                  Start your personalized learning journey across academics, skills, AI study support, and future career planning.
                </p>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-slate-100">
                <p className="font-bold text-sky-200 uppercase tracking-wider">
                  Account Safety Promise
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-300 shrink-0 mt-0.5" />
                    <span>Unique username enforcement prevents duplicate profiles.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-300 shrink-0 mt-0.5" />
                    <span>Passwords are securely hashed before storage.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-300 shrink-0 mt-0.5" />
                    <span>Email &amp; phone details are never exposed publicly.</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 border-t border-white/15 pt-5 text-xs text-slate-300">
              {rulesAccepted ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  Platform Rules &amp; Guidelines accepted
                </span>
              ) : (
                <Link to="/rules" className="inline-flex items-center gap-1.5 text-sky-200 hover:text-white underline">
                  <ShieldCheck className="h-4 w-4" />
                  Review Platform Rules &amp; Guidelines
                </Link>
              )}
            </div>
          </div>

          {/* Right registration form */}
          <div className="p-6 sm:p-10 lg:col-span-7">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-navy-900">Sign Up</h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                Secure Registration
              </span>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Full Name */}
              <div>
                <label htmlFor="fullName" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={handleChange("fullName")}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-navy-900 outline-none transition-all ${
                      errors.fullName
                        ? "border-red-400 bg-red-50/40 focus:border-red-500"
                        : "border-slate-300 bg-white focus:border-brand-purple focus:ring-2 focus:ring-purple-100"
                    }`}
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* Unique Username */}
              <div>
                <label htmlFor="username" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Unique Username
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="username"
                    type="text"
                    value={formData.username}
                    onChange={handleChange("username")}
                    placeholder="e.g., arjun_learner"
                    autoComplete="username"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-navy-900 outline-none transition-all ${
                      errors.username || usernameStatus.state === "taken"
                        ? "border-red-400 bg-red-50/40 focus:border-red-500"
                        : usernameStatus.state === "available"
                        ? "border-emerald-400 bg-emerald-50/20 focus:border-emerald-500"
                        : "border-slate-300 bg-white focus:border-brand-purple focus:ring-2 focus:ring-purple-100"
                    }`}
                  />
                </div>
                {errors.username ? (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.username}
                  </p>
                ) : usernameStatus.state === "taken" ? (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {usernameStatus.message}
                  </p>
                ) : usernameStatus.state === "available" ? (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {usernameStatus.message}
                  </p>
                ) : usernameStatus.state === "checking" ? (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {usernameStatus.message}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Must be unique across the platform (3–24 letters, numbers, or underscores).
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange("email")}
                    placeholder="student@example.com"
                    autoComplete="email"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-navy-900 outline-none transition-all ${
                      errors.email
                        ? "border-red-400 bg-red-50/40 focus:border-red-500"
                        : "border-slate-300 bg-white focus:border-brand-purple focus:ring-2 focus:ring-purple-100"
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange("password")}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-11 text-sm text-navy-900 outline-none transition-all ${
                      errors.password
                        ? "border-red-400 bg-red-50/40 focus:border-red-500"
                        : "border-slate-300 bg-white focus:border-brand-purple focus:ring-2 focus:ring-purple-100"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-navy-900"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {formData.password && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <span
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            strengthScore >= level
                              ? strengthColors[strengthScore]
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] font-medium text-slate-500">
                      Password strength: {strengthLabels[strengthScore]}
                    </p>
                  </div>
                )}

                {errors.password && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={handleChange("confirmPassword")}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-11 text-sm text-navy-900 outline-none transition-all ${
                      errors.confirmPassword
                        ? "border-red-400 bg-red-50/40 focus:border-red-500"
                        : "border-slate-300 bg-white focus:border-brand-purple focus:ring-2 focus:ring-purple-100"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-navy-900"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create Account
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="font-bold text-brand-purple hover:underline">
                Login here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
