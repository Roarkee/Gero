// Blue brand panel beside the sign-in and sign-up forms. Shows the product
// instead of describing it: today's work when signing in, the set-up checklist
// when signing up.
import { clsx } from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Receipt, Send } from "lucide-react";
import {
  AppNotification,
  Logo,
  RevealGroup,
  RevealItem,
  easeOut,
  floatingCard,
  heroPanel,
} from "../../../components/brand";

// Pops a card into place after `delay` seconds. Wraps the card rather than
// replacing it, so the card's own rotate classes aren't overridden.
function Pop({ delay = 0, className, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: easeOut, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const glassCard =
  "rounded-3xl border border-white/15 bg-night-900/80 p-5 shadow-[0_30px_60px_rgba(2,6,23,0.5)] backdrop-blur-xl sm:p-6";

const CAPTIONS = {
  signin: "Pick up right where you left off.",
  signup: "Set up in minutes. Free to start.",
};

export default function AuthVisual({ variant = "signin" }) {
  const isSignup = variant === "signup";
  return (
    <div
      className={clsx("relative flex h-full flex-col overflow-hidden rounded-[32px] p-10", heroPanel)}
    >
      <div aria-hidden="true" className="absolute -left-28 top-[45%] h-96 w-96 rounded-full bg-[#0b1650]/60" />
      <div aria-hidden="true" className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/15 blur-2xl" />

      <Logo className="relative self-start" />

      {/* Cross-fades when switching between sign-in and sign-up. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={variant}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.45, ease: easeOut }}
          className="relative flex flex-1 flex-col"
        >
          <div
            role="img"
            aria-label={
              isSignup
                ? "Gero's set-up checklist: create your account, add a client, start a project, send an invoice"
                : "A Gero workspace showing a payment received and today's tasks"
            }
            className="relative flex flex-1 items-center justify-center py-10"
          >
            {isSignup ? <SignupPicture /> : <SigninPicture />}
          </div>

          <p className="relative max-w-sm text-balance text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-white">
            {CAPTIONS[variant]}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const TODAY = [
  { icon: Send, title: "Send proposal", detail: "Lumen Studio", tag: "Due today", tagClass: "bg-amber-400/15 text-amber-300" },
  { icon: Clock, title: "Booking page", detail: "1:24:10 tracked today" },
  { icon: Receipt, title: "INV-0043", detail: "Due in 3 days", amount: "GH₵ 12,000" },
];

function SigninPicture() {
  return (
    <div className="relative w-full max-w-[380px]">
      <div className="relative z-10 -mb-6 flex justify-end">
        <Pop delay={0.55}>
          <AppNotification title="Payment received">
            Received GH₵ 6,000.00 from Harbour Coffee for invoice #INV-0042.
          </AppNotification>
        </Pop>
      </div>

      <Pop delay={0.2} className={glassCard}>
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-semibold text-night-50">Today</p>
          <span className="font-brand-mono text-[11px] text-night-400">3 items</span>
        </div>
        <RevealGroup as="ul" immediate delay={0.35} className="mt-4 space-y-2">
          {TODAY.map(({ icon: Icon, title, detail, tag, tagClass, amount }) => (
            <RevealItem as="li" y={10} key={title} className="flex items-center gap-3 rounded-2xl bg-night-800/80 px-3.5 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-night-50">{title}</span>
                <span className="block truncate text-[12px] text-night-400">{detail}</span>
              </span>
              {tag && <span className={clsx("shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium", tagClass)}>{tag}</span>}
              {amount && <span className="shrink-0 font-brand-mono text-[12px] tabular-nums text-night-300">{amount}</span>}
            </RevealItem>
          ))}
        </RevealGroup>
      </Pop>

      <div className="relative -mt-3 ml-[-24px] w-[200px] -rotate-[4deg]">
        <Pop delay={0.75} className={floatingCard}>
          <div className="flex items-baseline justify-between">
            <p className="text-[18px] font-semibold tabular-nums tracking-[-0.02em]">GH₵ 48,250</p>
            <span className="text-[11px] font-semibold text-emerald-600">+18%</span>
          </div>
          <p className="text-[11px] text-slate-500">Revenue this quarter</p>
          <svg viewBox="0 0 160 36" className="mt-2 h-9 w-full" aria-hidden="true">
            <path
              d="M0,30 C18,28 26,20 42,22 C58,24 66,12 84,14 C102,16 112,8 128,7 C142,6 150,3 160,2"
              fill="none"
              stroke="#6199f6"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </Pop>
      </div>
    </div>
  );
}

const SETUP_STEPS = ["Create your account", "Add your first client", "Start a project", "Send your first invoice"];

function SignupPicture() {
  return (
    <div className="relative w-full max-w-[380px]">
      <div className="relative z-10 -mb-6 flex justify-end">
        <Pop delay={0.6}>
          <AppNotification title="Payment received">
            Received GH₵ 12,000.00 from your first client for invoice #INV-0001.
          </AppNotification>
        </Pop>
      </div>

      <Pop delay={0.2} className={glassCard}>
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-semibold text-night-50">Get set up</p>
          <span className="font-brand-mono text-[11px] text-night-400">1 of 4</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-night-700">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "25%" }}
            transition={{ duration: 0.8, ease: easeOut, delay: 0.5 }}
            className="h-full rounded-full bg-accent"
          />
        </div>
        <RevealGroup as="ol" immediate delay={0.35} className="mt-5 space-y-2">
          {SETUP_STEPS.map((step, i) => {
            const current = i === 0;
            return (
              <RevealItem
                as="li"
                y={10}
                key={step}
                className={clsx(
                  "flex items-center gap-3 rounded-2xl border px-3.5 py-3",
                  current ? "border-accent/40 bg-accent/10" : "border-transparent bg-night-800/80",
                )}
              >
                <span
                  className={clsx(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-brand-mono text-[12px]",
                    current
                      ? "bg-accent font-semibold text-night-900 shadow-[0_0_0_4px_rgba(97,153,246,0.25)]"
                      : "border border-night-600 text-night-400",
                  )}
                >
                  {i + 1}
                </span>
                <span className={clsx("text-[13px] font-medium", current ? "text-night-50" : "text-night-300")}>{step}</span>
                {current && (
                  <span className="ml-auto rounded-full bg-accent/20 px-2.5 py-0.5 text-[11px] font-medium text-accent">
                    You're here
                  </span>
                )}
              </RevealItem>
            );
          })}
        </RevealGroup>
      </Pop>
    </div>
  );
}
