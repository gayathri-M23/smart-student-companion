import { Sparkles, Trophy, BookOpenCheck, Bot } from "lucide-react";

export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg animate-fade-up">
      {/* Glow backdrop */}
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-brand-purple/40 via-blue-500/20 to-brand-sky/40 blur-2xl" />

      {/* Main glass preview card */}
      <div className="relative rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-sky text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Unified Student Workspace</p>
              <p className="text-xs text-sky-200">KG to Grade 12 • College • Graduates</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 border border-emerald-400/30">
            AI Ready
          </span>
        </div>

        {/* Custom vector student journey illustration */}
        <div className="my-5 rounded-2xl bg-gradient-to-br from-navy-900/90 to-indigo-950/90 p-5 border border-white/10">
          <svg
            viewBox="0 0 380 180"
            className="w-full h-auto"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Illustration of student learning journey across grades and skills"
          >
            <defs>
              <linearGradient id="pathLine" x1="20" y1="140" x2="355" y2="35" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#F8FAFC" />
              </linearGradient>
            </defs>

            {/* Subtle grid lines */}
            <path d="M20 145H360" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
            <path d="M20 100H360" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
            <path d="M20 55H360" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />

            {/* Ascending learning path */}
            <path
              d="M36 138C90 135 110 92 162 92C212 92 228 56 276 56C312 56 328 38 348 32"
              stroke="url(#pathLine)"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Milestone nodes */}
            <circle cx="36" cy="138" r="10" fill="#38BDF8" />
            <circle cx="162" cy="92" r="10" fill="#818CF8" />
            <circle cx="276" cy="56" r="10" fill="#A855F7" />
            <circle cx="348" cy="32" r="12" fill="#FFFFFF" />
            <circle cx="348" cy="32" r="6" fill="#6D28D9" />

            {/* Labels */}
            <rect x="14" y="154" width="66" height="20" rx="6" fill="rgba(56,189,248,0.18)" />
            <text x="47" y="168" textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="600">
              KG – G5
            </text>

            <rect x="124" y="110" width="76" height="20" rx="6" fill="rgba(129,140,248,0.22)" />
            <text x="162" y="124" textAnchor="middle" fill="#E0E7FF" fontSize="10" fontWeight="600">
              G6 – G12
            </text>

            <rect x="234" y="74" width="84" height="20" rx="6" fill="rgba(168,85,247,0.24)" />
            <text x="276" y="88" textAnchor="middle" fill="#F3E8FF" fontSize="10" fontWeight="600">
              College Prep
            </text>

            <rect x="284" y="4" width="84" height="20" rx="6" fill="rgba(255,255,255,0.2)" />
            <text x="326" y="18" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
              Future Career
            </text>
          </svg>
        </div>

        {/* Floating mini feature pills */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-3.5 text-white">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold mb-1">
              <BookOpenCheck className="h-4 w-4" />
              Study &amp; Quizzes
            </div>
            <p className="text-xs text-slate-200">Notes, worksheets &amp; verified chapter tests</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/10 p-3.5 text-white">
            <div className="flex items-center gap-2 text-purple-300 text-xs font-semibold mb-1">
              <Trophy className="h-4 w-4" />
              Points &amp; Badges
            </div>
            <p className="text-xs text-slate-200">Streaks, milestones &amp; safe leaderboards</p>
          </div>
        </div>
      </div>

      {/* Floating badge */}
      <div className="hidden sm:flex absolute -bottom-5 -left-6 items-center gap-2.5 rounded-2xl bg-white px-4 py-3 shadow-card border border-slate-100 animate-float-slow">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-brand-purple">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-bold text-navy-900">Every Stage Supported</p>
          <p className="text-[11px] text-slate-500">Auto-updating learning groups</p>
        </div>
      </div>
    </div>
  );
}
