import { Link } from "react-router-dom";
import { PLATFORM_BRAND } from "../data/platformContent";

export default function BrandLogo({ dark = false, showTagline = false, to = "/" }) {
  const content = (
    <div className="inline-flex items-center gap-3 group">
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 via-brand-purple to-brand-sky shadow-glow transition-transform duration-300 group-hover:scale-105">
        <svg
          viewBox="0 0 48 48"
          className="h-7 w-7"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M24 10L6 18.5L24 27L42 18.5L24 10Z" fill="#FFFFFF" />
          <path
            d="M13 23.5V33C13 36.2 17.9 39.5 24 39.5C30.1 39.5 35 36.2 35 33V23.5L24 28.6L13 23.5Z"
            fill="#BAE6FD"
          />
          <path
            d="M40 20V30"
            stroke="#E0F2FE"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="40" cy="31.5" r="2.5" fill="#38BDF8" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span
          className={`text-sm sm:text-base font-extrabold tracking-tight leading-tight ${
            dark ? "text-white" : "text-navy-900"
          }`}
        >
          {PLATFORM_BRAND.name}
        </span>
        {showTagline && (
          <span
            className={`text-[11px] sm:text-xs font-medium ${
              dark ? "text-sky-200" : "text-slate-500"
            }`}
          >
            {PLATFORM_BRAND.tagline}
          </span>
        )}
      </div>
    </div>
  );

  if (!to) return content;

  return (
    <Link to={to} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple rounded-xl">
      {content}
    </Link>
  );
}
