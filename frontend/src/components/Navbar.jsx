import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  LogIn,
  LogOut,
  UserPlus,
  ShieldCheck,
  LayoutDashboard,
  UserCircle,
  Sparkles,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, isAuthenticated, logout } = useAuth();

  const scrollToSection = (sectionId) => {
    setMobileOpen(false);
    if (location.pathname !== "/") {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 120);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors px-3 py-2 rounded-lg ${
      isActive
        ? "text-brand-purple bg-purple-50"
        : "text-slate-700 hover:text-navy-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo showTagline />

        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          {!isAuthenticated && (
            <>
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="text-sm font-semibold text-slate-700 hover:text-navy-900 hover:bg-slate-100 transition-colors px-3 py-2 rounded-lg"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("how-it-works")}
                className="text-sm font-semibold text-slate-700 hover:text-navy-900 hover:bg-slate-100 transition-colors px-3 py-2 rounded-lg"
              >
                How It Works
              </button>
            </>
          )}
          <NavLink to="/rules" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-purple" />
              Rules &amp; Guidelines
            </span>
          </NavLink>

          {isAuthenticated && user.role === "admin" && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <LayoutDashboard className="h-4 w-4 text-brand-purple" />
                Admin Console
              </span>
            </NavLink>
          )}

          {isAuthenticated && user.role !== "admin" && user.rules_accepted && !user.onboarding_completed && (
            <NavLink to="/onboarding" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-brand-purple" />
                Onboarding
              </span>
            </NavLink>
          )}

          {isAuthenticated && user.role !== "admin" && user.onboarding_completed && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <LayoutDashboard className="h-4 w-4 text-brand-purple" />
                  Dashboard
                </span>
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <UserCircle className="h-4 w-4 text-brand-purple" />
                  My Profile
                </span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="flex flex-col items-end pr-1">
                <span className="text-xs font-bold text-navy-900">
                  @{user.username}
                </span>
                <span className="text-[11px] font-medium text-brand-purple">
                  {profile?.learning_group || "Setup in progress"}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition-all hover:border-brand-purple/40 hover:bg-slate-50"
              >
                <LogIn className="h-4 w-4 text-brand-purple" />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 via-brand-purple to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-all hover:opacity-95 hover:-translate-y-0.5"
              >
                <UserPlus className="h-4 w-4" />
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-navy-900 hover:bg-slate-100 lg:hidden"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="flex flex-col space-y-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-100"
            >
              Home
            </Link>
            {!isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => scrollToSection("features")}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Features
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("how-it-works")}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  How It Works
                </button>
              </>
            )}
            <Link
              to="/rules"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Rules &amp; Guidelines
            </Link>

            {isAuthenticated ? (
              <>
                {user.rules_accepted && !user.onboarding_completed && (
                  <Link
                    to="/onboarding"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-purple hover:bg-purple-50"
                  >
                    Complete Onboarding
                  </Link>
                )}
                {user.onboarding_completed && (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-100"
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-3 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-100"
                    >
                      My Profile
                    </Link>
                  </>
                )}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-navy-900">@{user.username}</p>
                    <p className="text-[11px] text-slate-500">
                      {profile?.learning_group || "Onboarding pending"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-navy-900"
                >
                  <LogIn className="h-4 w-4 text-brand-purple" />
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-navy-900 to-brand-purple px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
