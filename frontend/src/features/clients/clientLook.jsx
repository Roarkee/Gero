// How clients look across the Clients pages: stages, health, avatars,
// follow-up dates and history entries.
import { differenceInCalendarDays, format } from "date-fns";
import {
  ArrowRightLeft,
  Banknote,
  CalendarCheck,
  CalendarClock,
  FolderCheck,
  FolderPlus,
  Mail,
  Phone,
  StickyNote,
  TriangleAlert,
  UserPlus,
  Users,
} from "lucide-react";
import { clsx } from "clsx";

import { Pill, formatMoney, toNumber } from "@/components/app";

// ── Stages ───────────────────────────────────────────────────────────────────
// The backend's twelve statuses, in pipeline order, in three groups.

export const GROUPS = [
  { id: "leads", label: "Leads" },
  { id: "current", label: "Current" },
  { id: "past", label: "Past" },
];

export const STAGES = [
  { value: "lead", label: "Lead", group: "leads", tone: "accent" },
  { value: "inquiry", label: "Inquiry", group: "leads", tone: "accent" },
  { value: "proposal_sent", label: "Proposal sent", group: "leads", tone: "accent" },
  { value: "negotiating", label: "Negotiating", group: "leads", tone: "accent" },
  { value: "onboarding", label: "Onboarding", group: "current", tone: "good" },
  { value: "active", label: "Active", group: "current", tone: "good" },
  { value: "waiting_on_client", label: "Waiting on client", group: "current", tone: "warning" },
  { value: "revision", label: "Revision", group: "current", tone: "good" },
  { value: "completed", label: "Completed", group: "past", tone: "neutral" },
  { value: "paused", label: "Paused", group: "past", tone: "neutral" },
  { value: "dormant", label: "Dormant", group: "past", tone: "neutral" },
  { value: "churned", label: "Lost", group: "past", tone: "danger" },
];

export const DOT = { good: "rgb(var(--good))", warning: "rgb(var(--warning))", accent: "rgb(var(--accent))", danger: "rgb(var(--danger))", neutral: "rgb(var(--night-400))" };

export function stageOf(status) {
  const stage = STAGES.find((s) => s.value === status) || { value: status, label: status || "Unknown", group: "past", tone: "neutral" };
  return { ...stage, color: DOT[stage.tone] };
}

export function StagePill({ status, className }) {
  const stage = stageOf(status);
  return (
    <Pill tone={stage.tone} dot className={className}>
      {stage.label}
    </Pill>
  );
}

// ── Health ───────────────────────────────────────────────────────────────────

export const HEALTH = {
  healthy: { label: "Healthy", tone: "good" },
  stable: { label: "Stable", tone: "accent" },
  at_risk: { label: "At risk", tone: "warning" },
  critical: { label: "Critical", tone: "danger" },
};

export const healthOf = (label) => HEALTH[label] || { label: label || "Unknown", tone: "neutral" };

export function HealthPill({ client, className }) {
  const health = healthOf(client.health_label);
  return (
    <Pill tone={health.tone} className={className}>
      {health.label}
      <span className="tabular-nums opacity-70">{client.health_score}</span>
    </Pill>
  );
}

// ── Avatar ───────────────────────────────────────────────────────────────────

export function initials(name = "") {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

const avatarSizes = {
  sm: "h-[30px] w-[30px] text-[11px] rounded-[9px]",
  md: "h-[38px] w-[38px] text-[13px] rounded-[11px]",
  lg: "h-[56px] w-[56px] text-[18px] rounded-[16px]",
};

export function ClientAvatar({ name, size = "md", className }) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "grid shrink-0 place-items-center border border-fg/[0.08] bg-gradient-to-br from-fg/[0.13] to-fg/[0.03] font-semibold tracking-[0.02em] text-night-50",
        avatarSizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

// The company line under a name, when it says something the name doesn't.
export const companyLine = (client) =>
  client.company_name && client.company_name !== client.name ? client.company_name : client.email;

// ── Dates ────────────────────────────────────────────────────────────────────

// A follow-up date in words: "Today, 10:00", "Tomorrow, 09:00", "Thursday", "3 days late".
export function followUpInfo(iso, now = new Date()) {
  if (!iso) return null;
  const date = new Date(iso);
  const days = differenceInCalendarDays(date, now);
  const late = date < now;
  const time = format(date, "HH:mm");
  let label;
  if (late) {
    const ago = -days;
    label = ago === 0 ? `Today, ${time}` : ago === 1 ? "1 day late" : `${ago} days late`;
  } else if (days === 0) label = `Today, ${time}`;
  else if (days === 1) label = `Tomorrow, ${time}`;
  else if (days < 7) label = `${format(date, "EEEE")}, ${time}`;
  else label = format(date, "d MMM");
  return { date, days, late, today: days === 0, label, full: format(date, "EEE d MMM yyyy, HH:mm") };
}

// "Today", "Yesterday", "12 days ago", "Never".
export function sinceText(iso, now = new Date()) {
  if (!iso) return "Never";
  const days = differenceInCalendarDays(now, new Date(iso));
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 60) return `${days} days ago`;
  const months = Math.round(days / 30);
  return months < 12 ? `${months} months ago` : `${Math.round(days / 365)} year${days >= 730 ? "s" : ""} ago`;
}

// ── Money ────────────────────────────────────────────────────────────────────

export function budgetText(min, max) {
  const lo = toNumber(min);
  const hi = toNumber(max);
  if (lo && hi) return lo === hi ? formatMoney(lo, 0) : `${formatMoney(lo, 0)}–${hi.toLocaleString("en-GB")}`;
  if (lo) return `From ${formatMoney(lo, 0)}`;
  if (hi) return `Up to ${formatMoney(hi, 0)}`;
  return null;
}

// ── History ──────────────────────────────────────────────────────────────────

const ACTIVITY = {
  call: { icon: Phone, label: "Call" },
  email: { icon: Mail, label: "Email" },
  meeting: { icon: Users, label: "Meeting" },
  note: { icon: StickyNote, label: "Note" },
  status_change: { icon: ArrowRightLeft, label: "Stage" },
  client_created: { icon: UserPlus, label: "Added" },
  project_created: { icon: FolderPlus, label: "Project" },
  project_completed: { icon: FolderCheck, label: "Project", tone: "good" },
  follow_up_scheduled: { icon: CalendarClock, label: "Follow-up" },
  follow_up_completed: { icon: CalendarCheck, label: "Follow-up", tone: "good" },
  invoice_paid: { icon: Banknote, label: "Payment", tone: "good" },
  invoice_overdue: { icon: TriangleAlert, label: "Invoice", tone: "warning" },
};

export const activityLook = (type) => ACTIVITY[type] || { icon: StickyNote, label: "Note" };

// Calls, emails and meetings count as contact (they reset "last contact").
export const CONTACT_TYPES = ["call", "email", "meeting"];

export const CHANNELS = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "meeting", label: "Meeting" },
];

// The sentence for a history entry. Some entries carry details we can word
// better (and in the reader's own time zone) than the stored description.
export function activityText(activity) {
  const meta = activity.metadata || {};
  if (activity.activity_type === "status_change") {
    if (meta.status) return `Moved to ${stageOf(meta.status).label}.`;
    // Older entries only have the sentence: "Status changed to Waiting On Client."
    const named = /^Status changed to (.+?)\.?$/i.exec(activity.description || "")?.[1]?.toLowerCase();
    const stage = named && STAGES.find((s) => s.label.toLowerCase() === named || s.value === named.replace(/ /g, "_"));
    if (stage) return `Moved to ${stage.label}.`;
  }
  if (activity.activity_type === "follow_up_scheduled" && meta.followup_at) {
    const when = format(new Date(meta.followup_at), "EEE d MMM, HH:mm");
    const channel = CHANNELS.find((c) => c.value === meta.channel);
    return channel ? `${channel.label} planned for ${when}.` : `Follow-up set for ${when}.`;
  }
  return activity.description;
}
