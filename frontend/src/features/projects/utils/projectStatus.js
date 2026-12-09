/**
 * How a project's status is shown. Backend status choices:
 *   active | inactive | completed | cancelled
 * plus the separate `archived` flag. `tone` is a Pill tone from components/app.
 * "inactive" is shown as "On hold", which is what it means for a freelancer.
 */
const CONFIG = {
  active: { label: "Active", tone: "good" },
  inactive: { label: "On hold", tone: "warning" },
  completed: { label: "Completed", tone: "accent" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export function getStatusConfig(project) {
  if (!project) return { label: "Unknown", tone: "neutral" };
  if (project.archived) return { label: "Archived", tone: "neutral" };
  return CONFIG[project.status] || { label: project.status ?? "Unknown", tone: "neutral" };
}

export const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

// What to send when the status changes. The backend keeps a separate
// `completed` flag (the insights read it) and a `completed_at` date, so both
// follow the status.
export function statusPatch(status) {
  return status === "completed"
    ? { status, completed: true, completed_at: new Date().toISOString() }
    : { status, completed: false, completed_at: null };
}

// Order for lists: work in progress first.
export const STATUS_ORDER = { active: 0, inactive: 1, completed: 2, cancelled: 3 };

// Task priority: label and the colour of its flag.
export const PRIORITY = {
  low: { label: "Low", color: "rgb(var(--night-400))" },
  medium: { label: "Medium", color: "rgb(var(--accent))" },
  high: { label: "High", color: "rgb(var(--warning))" },
  urgent: { label: "Urgent", color: "rgb(var(--danger))" },
};

export const PRIORITY_OPTIONS = ["low", "medium", "high", "urgent"];

// "Due in 5 days", "Due tomorrow", "Due today", "3 days late". `days` is calendar days from today.
export function dueText(days) {
  if (days === null || days === undefined || Number.isNaN(days)) return null;
  if (days < 0) return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} late`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}
