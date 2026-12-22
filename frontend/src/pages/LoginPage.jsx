import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  AtSign,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Shield,
  Loader2,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { getPostAuthDestination, useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={getPostAuthDestination(user)} replace />;
  }

  const validate = () => {
    const nextErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = "Please enter your username or email address.";
    }
    if (!password) {
      nextErrors.password = "Please enter your password.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await login({
        identifier: identifier.trim(),
        password,
      });
      navigate(getPostAuthDestination(data.user), { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-soft-surface py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card md:grid-cols-12">
          {/* Left panel */}
          <div className="bg-hero-gradient p-8 text-white md:col-span-5 flex flex-col justify-between">
            <div className="space-y-5">
              <BrandLogo dark showTagline to={null} />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold">Welcome Back!</h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                  Log in to pick up your study streak, AI study chats, daily tasks, and personalized group resources.
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-slate-200 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sky-200">
                <Shield className="h-4 w-4 text-brand-sky" />
                Protected Student Access
              </div>
              <p className="leading-relaxed">
                Keep your password private and never share your login details with anyone.
              </p>
            </div>
          </div>

          {/* Right login form */}
          <div className="p-6 sm:p-10 md:col-span-7">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-navy-900">Student Login</h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                Secure Auth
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

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label htmlFor="identifier" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Username or Email
                </label>
                <div className="relative">
                  <AtSign className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setServerError("");
                      if (errors.identifier) {
                        setErrors((prev) => ({ ...prev, identifier: undefined }));
                      }
                    }}
                    placeholder="Enter username or email"
                    autoComplete="username"
                    className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-navy-900 outline-none transition-all ${
                      errors.identifier
                        ? "border-red-400 bg-red-50/40 focus:border-red-500"
                        : "border-slate-300 bg-white focus:border-brand-purple focus:ring-2 focus:ring-purple-100"
                    }`}
                  />
                </div>
                {errors.identifier && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.identifier}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="loginPassword" className="block text-sm font-semibold text-navy-900 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="loginPassword"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setServerError("");
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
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
                {errors.password && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Logging In...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    Login
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex flex-col items-center gap-2 text-sm text-slate-600">
              <p>
                New to Smart Student Companion?{" "}
                <Link to="/register" className="font-bold text-brand-purple hover:underline">
                  Create an account
                </Link>
              </p>
              <Link to="/rules" className="text-xs font-medium text-slate-500 hover:text-navy-900">
                Review Platform Rules &amp; Guidelines
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
