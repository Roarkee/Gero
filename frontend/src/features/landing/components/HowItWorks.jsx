// Four steps from first message to payment, each shown as a small piece of UI.
import { clsx } from "clsx";
import { Check, Sparkles } from "lucide-react";
import { RevealGroup, RevealItem } from "../../../components/brand";

const STEPS = [
  { title: "A client reaches out", label: "A message from a client asking for a website and menu redesign", Visual: Brief },
  { title: "AI drafts the proposal", label: "An AI-drafted proposal priced at 12,000 cedis, accepted by the client", Visual: Proposal },
  { title: "You do the work", label: "A task list with two tasks done and a timer running", Visual: Tasks },
  { title: "You get paid", label: "A payment of 12,000 cedis received by mobile money", Visual: Paid },
];

export default function HowItWorks() {
  return (
    <RevealGroup as="ol" stagger={0.12} className="relative grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
      <div aria-hidden="true" className="absolute left-6 right-6 top-[22px] hidden border-t border-dashed border-night-500/70 lg:block" />
      {STEPS.map(({ title, label, Visual }, i) => (
        <RevealItem as="li" key={title} className="relative">
          <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border border-night-500 bg-night-950 font-brand-mono text-[13px] text-accent">
            0{i + 1}
          </span>
          <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em] text-night-50">{title}</h3>
          <div
            role="img"
            aria-label={label}
            className="mt-5 flex h-[164px] flex-col justify-center rounded-3xl border border-night-600/60 bg-night-800/60 p-5"
          >
            <Visual />
          </div>
        </RevealItem>
      ))}
    </RevealGroup>
  );
}

function Brief() {
  return (
    <div className="flex items-end gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-300 text-[11px] font-semibold text-night-900">
        HC
      </span>
      <div className="rounded-2xl rounded-bl-md bg-night-700 px-4 py-3 text-[13px] leading-[1.5] text-night-300">
        Hi! Can you redesign our website and menu?
      </div>
    </div>
  );
}

function Proposal() {
  return (
    <div className="rounded-2xl bg-night-900/70 p-4">
      <p className="flex items-center gap-1.5 font-brand-mono text-[10px] uppercase tracking-[0.08em] text-accent">
        <Sparkles className="h-3 w-3" /> Proposal
      </p>
      <div className="mt-3 space-y-1.5">
        <div className="h-1.5 w-full rounded bg-night-600" />
        <div className="h-1.5 w-3/4 rounded bg-night-600" />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-brand-mono text-[13px] tabular-nums text-night-50">GH₵ 12,000</span>
        <span className="rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">Accepted</span>
      </div>
    </div>
  );
}

const TASKS = [
  { name: "Wireframes", done: true },
  { name: "Menu design", done: true },
  { name: "Booking page", done: false },
];

function Tasks() {
  return (
    <div className="space-y-2">
      {TASKS.map((t) => (
        <div key={t.name} className="flex items-center gap-3 text-[13px]">
          <span
            className={clsx(
              "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md",
              t.done ? "bg-accent text-night-900" : "border-2 border-night-500",
            )}
          >
            {t.done && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          <span className={t.done ? "text-night-400 line-through" : "text-night-50"}>{t.name}</span>
          {!t.done && (
            <span className="ml-auto rounded-full bg-accent/10 px-2 py-0.5 font-brand-mono text-[11px] tabular-nums text-accent">
              1:24:10
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Paid() {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#bbf7d0_0%,#22c55e_45%,#0f6b35_100%)] shadow-lg shadow-emerald-500/20">
        <Check className="h-6 w-6 text-white" strokeWidth={3} />
      </span>
      <div>
        <p className="text-[22px] font-semibold tabular-nums tracking-[-0.02em] text-night-50">GH₵ 12,000</p>
        <p className="text-[12px] text-night-400">Received · Mobile money</p>
      </div>
    </div>
  );
}
