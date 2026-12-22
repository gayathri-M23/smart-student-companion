import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CheckSquare,
  Compass,
  Gamepad2,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const MODULE_META = {
  tasks: {
    title: "Daily Tasks & Chapter Tests",
    phase: "Phase 4",
    icon: CheckSquare,
    summary:
      "Create personal study tasks with deadlines, complete platform challenges, and validate your knowledge with chapter-wise tests to earn verified points.",
    highlights: [
      "Personal study task planner with deadlines and completion tracking",
      "Short chapter-wise quizzes with server-side answer validation",
      "Verified points awarded on genuine completion (+10 daily, +20 mini test, +30 perfect score)",
    ],
  },
  "study-materials": {
    title: "Study Materials Library",
    phase: "Phase 4",
    icon: BookOpen,
    summary:
      "Browse organized subject notes, reference guides, sample question papers, practice worksheets, and mock tests tailored to your class and preferred language.",
    highlights: [
      "Filtered by Education Level, Class, Subject, Chapter, and Language",
      "Revision summaries, worksheets, and previous-year question sets",
      "Connected to your active Learning Group",
    ],
  },
  "ai-assistant": {
    title: "Private AI Study Assistant",
    phase: "Phase 5",
    icon: Bot,
    summary:
      "Ask any academic doubt privately, generate chapter summaries and notes, create practice quizzes, and receive step-by-step explanations tailored to your grade.",
    highlights: [
      "Individual private chat history per student",
      "Class, subject, and lesson-aware explanations & study plans",
      "Secure backend-only API integration with transparent configuration status",
    ],
  },
  "career-guidance": {
    title: "Career Guidance, Grade 12 & College Support",
    phase: "Phase 6",
    icon: Compass,
    summary:
      "Explore Engineering, Medical, Arts & Science, Commerce, Law, Design, Tech, and Government pathways—plus Grade 12 cut-off/admission guidance and college semester support.",
    highlights: [
      "Eligibility, entrance exams, college options, skills, and scholarships",
      "Special Grade 12 marks & cut-off estimation guidance",
      "College semester dashboard, internships, resume & placement prep",
    ],
  },
  "games-interests": {
    title: "Educational Games, Interests & Vacation Learning",
    phase: "Phase 7",
    icon: Gamepad2,
    summary:
      "Sharpen your mind with timed math, science, memory, vocabulary, and logic games, and explore creative hobbies from coding and drawing to public speaking.",
    highlights: [
      "Age-appropriate educational games with healthy screen-time limits",
      "Explore Your Interests paths for creative and practical hobbies",
      "Vacation Learning Group challenges for students awaiting college admission",
    ],
  },
  "help-centre": {
    title: "Help Centre",
    phase: "Phase 7",
    icon: HelpCircle,
    summary:
      "Access FAQs, platform usage guides, account support, technical assistance, and direct support requests whenever you need help.",
    highlights: [
      "Step-by-step platform guides and frequently asked questions",
      "Account, learning, and technical support request form",
      "Quick access to rules and student safety resources",
    ],
  },
};

export default function ModulePreviewPage() {
  const { moduleId } = useParams();
  const { profile } = useAuth();
  const meta = MODULE_META[moduleId] || MODULE_META.tasks;
  const Icon = meta.icon;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl bg-hero-gradient p-6 sm:p-10 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-white/10 px-3.5 py-1 text-xs font-bold text-sky-200">
            <Sparkles className="h-3.5 w-3.5" />
            Scheduled for {meta.phase}
          </span>
          <span className="rounded-full bg-purple-500/25 border border-purple-400/30 px-3.5 py-1 text-xs font-semibold text-purple-200">
            Your Group: {profile?.learning_group}
          </span>
        </div>

        <div className="mt-5 flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/20">
            <Icon className="h-7 w-7 text-sky-200" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{meta.title}</h1>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-200">
              {meta.summary}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <h2 className="text-lg font-bold text-navy-900">
          What This Module Will Provide
        </h2>
        <ul className="space-y-3">
          {meta.highlights.map((item) => (
            <li
              key={item}
              className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700"
            >
              <span className="mt-1.5 h-2 w-2 rounded-full bg-brand-purple shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-2xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Student Dashboard
          </Link>
          <Link
            to="/rewards"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-navy-900 hover:bg-slate-50"
          >
            Earn Daily Points Now
          </Link>
        </div>
      </div>
    </div>
  );
}
