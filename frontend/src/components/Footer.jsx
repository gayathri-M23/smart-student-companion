import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Shield, Server } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { PLATFORM_BRAND } from "../data/platformContent";
import { checkBackendHealth } from "../services/api";

export default function Footer() {
  const [backendInfo, setBackendInfo] = useState({ status: "checking", phase: null });

  useEffect(() => {
    let mounted = true;
    checkBackendHealth().then((result) => {
      if (!mounted) return;
      setBackendInfo({
        status: result.online ? "online" : "offline",
        phase: result.data?.phase ?? null,
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-navy-800">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo dark showTagline />
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {PLATFORM_BRAND.introMessage}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800/90 px-3 py-1 text-xs font-medium text-sky-200 border border-navy-700">
                <Shield className="h-3.5 w-3.5 text-brand-sky" />
                Child &amp; Student Privacy First
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800/90 px-3 py-1 text-xs font-medium text-purple-200 border border-navy-700">
                <Lock className="h-3.5 w-3.5 text-purple-400" />
                No Public Contact Exposure
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-sky-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/rules" className="hover:text-sky-300 transition-colors">
                  Rules &amp; Guidelines
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-sky-300 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-sky-300 transition-colors">
                  Student Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              System Status
            </h3>
            <div className="rounded-2xl border border-navy-800 bg-navy-900/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Server className="h-4 w-4 text-brand-sky" />
                Backend API Connection
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    backendInfo.status === "online"
                      ? "bg-emerald-400"
                      : backendInfo.status === "checking"
                      ? "bg-amber-400 animate-pulse"
                      : "bg-slate-500"
                  }`}
                />
                <span className="text-slate-300">
                  {backendInfo.status === "online"
                    ? `Flask API Connected (Phase ${backendInfo.phase || 2})`
                    : backendInfo.status === "checking"
                    ? "Checking Flask API..."
                    : "Flask API Offline (Start backend/app.py)"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                SQLite database, JWT authentication, and student onboarding active.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-navy-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {PLATFORM_BRAND.shortName}. All rights reserved.
          </p>
          <p className="text-sky-300/90 font-medium">{PLATFORM_BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
