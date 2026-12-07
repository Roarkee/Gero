// Shared pieces of the dark brand look (landing, sign-in, public pages).
import { useId, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { clsx } from "clsx";

export { PaymentReceivedCard, ctaPanel, floatingCard, heroPanel } from "./Decor";
export { PageTransition, Reveal, RevealGroup, RevealItem, easeOut } from "./Motion";

// Call once in every brand page. While the page is open, the root font size is
// the normal 16px (the app shrinks it to 13px) and in-page links scroll smoothly.
// Runs before paint, so there is no flash of the shrunken layout.
export function useBrandPage() {
  useLayoutEffect(() => {
    const classes = ["brand-scale", "motion-safe:scroll-smooth"];
    document.documentElement.classList.add(...classes);
    return () => document.documentElement.classList.remove(...classes);
  }, []);
}

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night-900";

// The Gero mark: a G with a coin landing in it. Same drawing as public/favicon.svg.
export function LogoMark({ className }) {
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

export function Logo({ to = "/", className }) {
  return (
    <Link
      to={to}
      aria-label="Gero home"
      className={clsx(
        "inline-flex items-center gap-2.5 rounded-lg font-brand text-[20px] font-semibold tracking-[-0.03em] text-night-50",
        focusRing,
        className,
      )}
    >
      <LogoMark />
      Gero
    </Link>
  );
}

export function Eyebrow({ children, icon: Icon, className }) {
  return (
    <p
      className={clsx(
        "flex items-center gap-2 font-brand-mono text-[12px] font-medium uppercase tracking-[0.08em] text-accent",
        className,
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {children}
    </p>
  );
}

const pillVariants = {
  primary: "bg-night-50 text-night-900 shadow-lg shadow-black/20 hover:bg-accent",
  outline: "border border-night-50/30 text-night-50 hover:border-night-50 hover:bg-night-50 hover:text-night-900",
  ghost: "text-night-300 hover:text-night-50",
  // For use on the blue brand panel, where the accent hover would disappear.
  inverse: "bg-white text-night-900 shadow-lg shadow-black/25 hover:bg-night-900 hover:text-white",
};

const pillSizes = {
  sm: "h-10 px-5 text-[14px]",
  md: "h-12 px-7 text-[15px]",
  lg: "h-14 px-9 text-[16px]",
};

// Class string for a pill button, so a <button> can match a PillLink.
// Pressing it gives a small squeeze; an arrow icon inside nudges right on hover.
export function pillClass(variant = "primary", size = "md", className) {
  return clsx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-brand font-medium transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.97] [&>svg:last-child]:transition-transform [&>svg:last-child]:duration-200 [&:hover>svg:last-child]:translate-x-0.5",
    pillVariants[variant],
    pillSizes[size],
    focusRing,
    className,
  );
}

// Router link styled as a pill. Pass `href` instead of `to` for in-page anchors.
export function PillLink({ to, href, variant, size, className, children, ...props }) {
  const classes = pillClass(variant, size, className);
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={classes} {...props}>
      {children}
    </Link>
  );
}
