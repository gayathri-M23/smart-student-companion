import React from 'react';

export function Logo({ light = false, size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sscLogoBg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B2B65" />
          <stop offset="55%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#sscLogoBg)" />
      {/* Open Book */}
      <path
        d="M12 18.5C12 17.4 12.9 16.5 14 16.5H22C23.1 16.5 24 17.4 24 18.5V33.5C24 33.5 20.5 31.8 14 31.8C12.9 31.8 12 30.9 12 29.8V18.5Z"
        fill="white"
        fillOpacity="0.95"
      />
      <path
        d="M36 18.5C36 17.4 35.1 16.5 34 16.5H26C24.9 16.5 24 17.4 24 18.5V33.5C24 33.5 27.5 31.8 34 31.8C35.1 31.8 36 30.9 36 29.8V18.5Z"
        fill={light ? '#DBEAFE' : '#E0F2FE'}
      />
      {/* Spark / Companion Star */}
      <path
        d="M24 9L25.6 13.4L30 15L25.6 16.6L24 21L22.4 16.6L18 15L22.4 13.4L24 9Z"
        fill="#FDE68A"
      />
    </svg>
  );
}
