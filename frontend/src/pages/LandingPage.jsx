import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  BookOpen,
  Trophy,
  Compass,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  UserPlus,
  LogIn,
  Layers,
} from "lucide-react";
import {
  PLATFORM_BRAND,
  LEARNING_STAGES,
  MAIN_FEATURES,
  WHAT_STUDENTS_CAN_DO,
  HOW_TO_USE_STEPS,
  PLATFORM_RULES,
} from "../data/platformContent";
import HeroIllustration from "../components/HeroIllustration";

const FEATURE_ICONS = {
  Bot,
  BookOpen,
  Trophy,
  Compass,
  GraduationCap,
  Sparkles,
};

export default function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-hero-gradient text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-white/10 px-4 py-1.5 text-xs sm:text-sm font-semibold text-sky-200 backdrop-blur-sm">
              <Sparkles className="h-4 w-4 text-brand-sky" />
              <span>AI-Powered Education Platform • KG to Graduates</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                <span className="text-gradient-light">{PLATFORM_BRAND.name}</span>
              </h1>
              <p className="text-lg sm:text-2xl font-semibold text-sky-200">
                &ldquo;{PLATFORM_BRAND.tagline}&rdquo;
              </p>
            </div>

            {/* Platform Introduction */}
            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-slate-200">
              {PLATFORM_BRAND.introMessage}
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-brand-purple via-violet-600 to-brand-sky px-7 py-3.5 text-base font-bold text-white shadow-glow transition-all hover:scale-[1.02] hover:opacity-95"
              >
                <UserPlus className="h-5 w-5" />
                Sign Up Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/10 px-7 py-3.5 text-base font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                <LogIn className="h-5 w-5 text-sky-300" />
                Login
              </Link>
              <Link
                to="/rules"
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-sky-200 hover:text-white underline-offset-4 hover:underline"
              >
                <ShieldCheck className="h-4 w-4" />
                Read Rules &amp; Guidelines
              </Link>
            </div>

            {/* Quick Trust Stats */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6 max-w-xl">
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-white">7 Groups</p>
                <p className="text-xs text-slate-300">KG to Graduates</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-sky-300">Private AI</p>
                <p className="text-xs text-slate-300">Doubt &amp; Study Help</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-purple-300">100% Safe</p>
                <p className="text-xs text-slate-300">Minor Privacy First</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Supported Educational Stages */}
      <section className="border-b border-slate-200 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-purple">
                <Layers className="h-3.5 w-3.5" />
                Automatic Learning Groups
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900">
                Built for Every Stage of Your Journey
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              As you move up a grade or enter college, your group updates automatically while preserving all your points, badges, and learning history.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {LEARNING_STAGES.map((stage) => (
              <div
                key={stage.id}
                className="group rounded-2xl border border-slate-200/90 bg-slate-50/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-card"
              >
                <span
                  className={`inline-block rounded-full bg-gradient-to-r ${stage.accent} px-3.5 py-1 text-xs font-bold text-white shadow-sm`}
                >
                  {stage.label}
                </span>
                <h3 className="mt-4 text-lg font-bold text-navy-900">{stage.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What Students Can Do + Main Features */}
      <section id="features" className="bg-soft-surface py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full bg-purple-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-purple">
              Platform Capabilities
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-navy-900">
              One Platform for Academics, Skills &amp; Future Planning
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Designed like a modern learning companion—combining AI tutoring, verified progress rewards, career guidance, and creativity.
            </p>
          </div>

          {/* What students can do banner */}
          <div className="mt-10 rounded-3xl border border-indigo-100 bg-white p-6 sm:p-8 shadow-card">
            <h3 className="text-lg font-bold text-navy-900 mb-4">
              What Students Can Do Here
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WHAT_STUDENTS_CAN_DO.map((item) => (
                <div key={item} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-purple mt-0.5" />
                  <span className="text-sm font-medium text-slate-700">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Main feature cards */}
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {MAIN_FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.icon] || Sparkles;
              return (
                <article
                  key={feature.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-brand-purple text-white shadow-sm">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-sky-200">
                        {feature.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-bold text-navy-900">
                      {feature.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How to Use the Website */}
      <section id="how-it-works" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <span className="inline-block rounded-full bg-sky-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
              How To Use The Website
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-navy-900">
              Get Started in Four Simple Steps
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_TO_USE_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-6 shadow-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-navy-900 text-sm font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rules & Guidelines Preview */}
      <section className="bg-navy-900 py-16 sm:py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-purple-200 border border-purple-400/30">
                <ShieldCheck className="h-4 w-4 text-brand-sky" />
                Community Standards
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
                Safe, Respectful &amp; Genuine Learning
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                Before entering the student dashboard, every learner reviews and agrees to our 9 core platform rules designed to keep Smart Student Companion helpful, honest, and safe for students of all ages.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/rules"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-purple to-brand-sky px-6 py-3 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95"
                >
                  View All 9 Rules &amp; Guidelines
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid gap-3 sm:grid-cols-3">
              {PLATFORM_RULES.slice(0, 6).map((rule) => (
                <div
                  key={rule.number}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-purple/80 text-xs font-bold text-white">
                    {rule.number}
                  </span>
                  <h3 className="mt-2.5 text-sm font-bold text-white">{rule.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {rule.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="bg-soft-surface py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-indigo-100 bg-white p-8 sm:p-12 shadow-card">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
              Ready to Start Your Smart Learning Journey?
            </h2>
            <p className="mt-3 text-slate-600 max-w-xl mx-auto">
              Create your student account or log in to access your personalized companion across school, college, skills, and career planning.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-glow transition-all hover:opacity-95"
              >
                <UserPlus className="h-4 w-4" />
                Create Student Account
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-bold text-navy-900 transition-all hover:bg-slate-50"
              >
                <LogIn className="h-4 w-4 text-brand-purple" />
                Login to Existing Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
