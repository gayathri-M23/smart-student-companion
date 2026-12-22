import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Layers,
  Trophy,
  UserCircle,
  Bot,
  BookOpen,
  Compass,
  Gamepad2,
  HelpCircle,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  CheckSquare,
  Medal,
  GraduationCap,
  Building2,
  Palette,
  Sun,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";

const PRIMARY_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/ai-assistant", label: "AI Study Assistant", icon: Bot },
  { to: "/tasks-tests", label: "Daily Tasks & Tests", icon: CheckSquare },
  { to: "/study-materials", label: "Study Materials", icon: BookOpen },
  { to: "/career-guidance", label: "Career Guidance", icon: Compass },
  { to: "/grade12-support", label: "Grade 12 Support", icon: Building2 },
  { to: "/college-support", label: "College Support", icon: GraduationCap },
  { to: "/vacation-learning", label: "Vacation Learning", icon: Sun },
  { to: "/games", label: "Educational Games", icon: Gamepad2 },
  { to: "/interests", label: "Explore Interests", icon: Palette },
  { to: "/groups", label: "Learning Group", icon: Layers },
  { to: "/rewards", label: "Points & Rewards", icon: Trophy },
  { to: "/leaderboard", label: "Leaderboard", icon: Medal },
  { to: "/help-centre", label: "Help Centre", icon: HelpCircle },
  { to: "/profile", label: "My Profile", icon: UserCircle },
];

const SHORTCUT_NAV = [];

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  const linkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
      isActive
        ? "bg-gradient-to-r from-brand-purple to-blue-600 text-white shadow-glow"
        : "text-slate-300 hover:bg-white/10 hover:text-white"
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-navy-950 text-white p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1 pt-1">
          <BrandLogo dark to="/dashboard" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Compact Student Badge */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <p className="text-sm font-bold text-white truncate">
            {profile?.full_name || user?.full_name}
          </p>
          <p className="text-xs text-sky-300 truncate">@{user?.username}</p>
          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="rounded-full bg-purple-500/25 border border-purple-400/30 px-2.5 py-0.5 font-semibold text-purple-200 truncate">
              {profile?.learning_group || "Learner"}
            </span>
            <span className="font-bold text-amber-300 shrink-0">
              {profile?.total_points ?? 0} pts
            </span>
          </div>
        </div>

        {/* Core Navigation */}
        <div>
          <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Student Workspace
          </p>
          <nav className="space-y-1" aria-label="Student sidebar">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={linkClass}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Learning Hubs (rendered only when optional shortcuts exist) */}
        {SHORTCUT_NAV.length > 0 && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Learning Hubs
            </p>
            <nav className="space-y-1" aria-label="Learning hubs">
              {SHORTCUT_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={linkClass}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200 shrink-0">
                      {item.phase}
                    </span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Bottom Links */}
      <div className="space-y-1.5 border-t border-white/10 pt-4">
        <NavLink
          to="/rules"
          onClick={() => setSidebarOpen(false)}
          className={linkClass}
        >
          <span className="flex items-center gap-3">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Platform Rules
          </span>
        </NavLink>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full overflow-y-auto shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Mobile/Tablet Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <BrandLogo to="/dashboard" />
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-100"
            aria-label="Open student menu"
          >
            <Menu className="h-5 w-5" />
            Menu
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
