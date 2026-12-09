// How proposals read and look, in one place.
import { BriefcaseBusiness, Clock, FileSignature, FileText, MessageSquareText, Wallet } from "lucide-react";

import { Pill, formatMoney, toNumber } from "@/components/app";

// The steps from a client's message to a project. `key` is the backend's name
// for each step's data; `noun` is how it's referred to elsewhere ("the price").
export const STEPS = [
  { key: "extraction", id: "brief", label: "Brief", title: "What they asked for", noun: "the brief", icon: MessageSquareText },
  { key: "scope", id: "hours", label: "Hours", title: "How long it will take", noun: "the hours", icon: Clock },
  { key: "pricing", id: "price", label: "Price", title: "What to charge", noun: "the price", icon: Wallet },
  { key: "proposal", id: "proposal", label: "Proposal", title: "The proposal", noun: "the proposal", icon: FileText },
  { key: "contract", id: "contract", label: "Contract", title: "The contract", noun: "the contract", icon: FileSignature },
  {
    key: "project_id",
    id: "project",
    label: "Project",
    title: "Set up the project",
    noun: "the project",
    icon: BriefcaseBusiness,
  },
];

export const stepIndex = (id) =>
  Math.max(
    0,
    STEPS.findIndex((s) => s.id === id),
  );

// What each "make the next step" button says, and what we say while it works.
export const MAKE = {
  brief: { button: "Read the brief", working: "Reading the brief…" },
  hours: { button: "Estimate the hours", working: "Working out how long each part takes…" },
  price: { button: "Work out the price", working: "Working out a fair price…" },
  proposal: { button: "Write the proposal", working: "Writing the proposal…" },
  contract: { button: "Draft the contract", working: "Drafting the contract…" },
  project: { button: "Create the project", working: "Setting up the project, task lists and tasks…" },
};

// A step made before an earlier one changed is out of date. Returns the
// earlier step that changed, or null. The project isn't checked: once it's
// made it lives on its own.
export function staleBecause(state, stepId) {
  const i = stepIndex(stepId);
  const mine = state?.updated?.[STEPS[i].key];
  if (!mine || stepId === "project") return null;
  for (let j = i - 1; j >= 0; j -= 1) {
    const theirs = state.updated[STEPS[j].key];
    if (theirs && new Date(theirs) > new Date(mine)) return STEPS[j];
  }
  return null;
}

// Whether a step has its data yet.
export const hasStep = (state, stepId) => {
  const key = STEPS[stepIndex(stepId)].key;
  return !!state?.[key];
};

// The furthest step with data, which is where a proposal opens.
export function furthestStep(state) {
  for (let i = STEPS.length - 1; i >= 0; i -= 1) if (state?.[STEPS[i].key]) return STEPS[i].id;
  return "brief";
}

// An amount in the proposal's currency. Cedis use the app's GH₵ format.
export function amountText(value, currency, decimals = 0) {
  const code = (currency || "GHS").toUpperCase();
  if (code === "GHS" || code === "GH₵") return formatMoney(value, decimals);
  return `${code} ${toNumber(value).toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

// Where a proposal is up to, for the list.
const STEP_PILL = {
  reading: { label: "Reading the brief", tone: "neutral" },
  failed: { label: "Couldn't read it", tone: "warning" },
  brief: { label: "Brief read", tone: "neutral" },
  scope: { label: "Hours estimated", tone: "neutral" },
  pricing: { label: "Priced", tone: "accent" },
  proposal: { label: "Proposal ready", tone: "accent" },
  contract: { label: "Contract ready", tone: "accent" },
  project: { label: "Project created", tone: "good" },
};

export function ProposalStepPill({ step }) {
  const look = STEP_PILL[step] || STEP_PILL.brief;
  return (
    <Pill tone={look.tone} dot>
      {look.label}
    </Pill>
  );
}

export const LEVEL = { low: "Low", medium: "Medium", high: "High", critical: "Critical" };

// How sure the AI is, in words.
export function confidenceText(value) {
  const n = toNumber(value);
  if (n >= 0.8) return "High";
  if (n >= 0.6) return "Medium";
  return "Low";
}

// Plain text in paragraphs, for letters and contracts.
export function Paragraphs({ text, className }) {
  return (
    <div className={className}>
      {String(text || "")
        .split(/\n{2,}/)
        .map((para, i) => (
          <p key={i} className="whitespace-pre-line [&:not(:first-child)]:mt-[12px]">
            {para}
          </p>
        ))}
    </div>
  );
}
