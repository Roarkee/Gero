import { useId } from "react";
import { clsx } from "clsx";

// The Gero mark: a G with a coin landing in it. Same drawing as public/favicon.svg.
export default function LogoMark({ className }) {
  // Each mark needs its own gradient id; useId's colons aren't safe inside url(#...).
  const gradientId = `gero-mark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={clsx("h-8 w-8 shrink-0", className)}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fb6ff" />
          <stop offset="0.45" stopColor="#4f7ff0" />
          <stop offset="1" stopColor="#1c2f8f" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M41.64 20.51 A15 15 0 1 0 47 32 H33"
        fill="none"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="49" cy="15" r="4.5" fill="#fff" />
    </svg>
  );
}
