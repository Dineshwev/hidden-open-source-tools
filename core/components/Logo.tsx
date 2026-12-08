import React from "react";

interface LogoProps {
  className?: string;
  size?: number;
}

export default function Logo({ className = "", size = 32 }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tcr-cloud-stroke" x1="10" y1="14" x2="54" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="tcr-rain" x1="22" y1="42" x2="40" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#13161b" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.5" />
      {/* Minimalist ribbon cloud outline */}
      <path
        d="M20 39h24.5a8.5 8.5 0 0 0 1.3-16.9A12 12 0 0 0 22.8 20a9.5 9.5 0 0 0-2.8 19Z"
        fill="#0b0d11"
        stroke="url(#tcr-cloud-stroke)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Crisp </> code mark */}
      <path
        d="M26.5 26.5 22.5 30l4 3.5M37.5 26.5l4 3.5-4 3.5M33.5 25.5l-3 9"
        fill="none"
        stroke="#f8fafc"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Three clean diagonal rain streaks */}
      <path
        d="M24 45.5 21.5 52M33 45.5 29.8 54.5M41.5 45.5 39 52"
        fill="none"
        stroke="url(#tcr-rain)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
