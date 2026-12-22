import { Link } from "react-router-dom";
import {
  CheckCircle2,
  GraduationCap,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCog,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function DashboardPreviewPage() {
  const { user, profile } = useAuth();

  return (
    <div className="bg-soft-surface py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Hero Card */}
        <div className="rounded-3xl bg-hero-gradient p-6 sm:p-10 text-white shadow-card">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/20 px-3.5 py-1 text-xs font-bold text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Authenticated &amp; Onboarded
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold">
                Welcome, {profile?.full_name || user?.full_name}!
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-slate-200">
                Your account, rules acceptance, and automatic student group assignment are saved in the database. Full interactive dashboard modules (tasks, quizzes, AI Study Assistant, and study materials) will be added starting in Phase 3.
              </p>
            </div>

            <Link
              to="/profile"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-navy-900 shadow-sm transition-all hover:bg-sky-50"
            >
              <UserCog className="h-4 w-4 text-brand-purple" />
              Review / Update Profile
            </Link>
          </div>
        </div>

        {/* Verified Profile & Group Cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-purple">
              <Layers className="h-4 w-4" />
              Learning Group
            </div>
            <p className="mt-2 text-lg font-extrabold text-navy-900">
              {profile?.learning_group}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {profile?.current_class_or_year}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              <GraduationCap className="h-4 w-4" />
              Institution
            </div>
            <p className="mt-2 text-lg font-extrabold text-navy-900 truncate">
              {profile?.school_or_college_name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {profile?.course_or_domain || "General Curriculum"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-600">
              <Trophy className="h-4 w-4" />
              Total Points
            </div>
            <p className="mt-2 text-2xl font-extrabold text-navy-900">
              {profile?.total_points ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Preserved across grade promotions
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              <ShieldCheck className="h-4 w-4" />
              Account Privacy
            </div>
            <p className="mt-2 text-lg font-extrabold text-navy-900">
              {profile?.is_minor ? "Minor Protected" : "Standard Private"}
            </p>
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {profile?.city} • {profile?.preferred_language}
            </p>
          </div>
        </div>

        {/* Interests & Next Phase Info */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand-purple" />
              Your Selected Interests
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(profile?.interests || []).map((interest) => (
                <span
                  key={interest}
                  className="rounded-full bg-purple-50 border border-purple-200 px-3.5 py-1.5 text-xs font-semibold text-brand-purple"
                >
                  {interest}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-navy-900">
              Upcoming in Phase 3
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Next, we will build the full sidebar Student Dashboard, achievements &amp; badges, daily progress tracking, and the interactive points &amp; reward system.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
