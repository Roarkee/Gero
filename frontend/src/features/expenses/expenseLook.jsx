// How expenses, categories and budgets read and look, in one place.
import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  endOfMonth,
  endOfQuarter,
  endOfYear,
  format,
  isSameMonth,
  isSameYear,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { clsx } from "clsx";

import { dayText, isoDay, toDay, todayIso } from "../invoices/invoiceLook";
import { toNumber } from "@/components/app";

export { dayText, isoDay, toDay, todayIso };

// "Spent" is orange across the app: Home's earnings chart, a project's budget.
export const SPENT_COLOR = "#e76624";

// Colours a category can take. Clear of the status colours (green, amber, red),
// which mean "fine", "careful" and "over" elsewhere on the page.
export const SWATCHES = ["#6199f6", "#a78bfa", "#f472b6", "#2dd4bf", "#fb923c", "#a3e635", "#d6b88a", "#94a3b8"];

// Common costs for a freelancer, offered when there are no categories yet.
export const SUGGESTED = [
  { name: "Software & tools", color: "#6199f6" },
  { name: "Equipment", color: "#a78bfa" },
  { name: "Internet & phone", color: "#2dd4bf" },
  { name: "Transport", color: "#fb923c" },
  { name: "Workspace", color: "#d6b88a" },
  { name: "Subcontractors", color: "#f472b6" },
  { name: "Marketing", color: "#a3e635" },
  { name: "Bank & MoMo fees", color: "#94a3b8" },
];

// The next swatch no category is using yet, so new ones look different.
export function nextSwatch(categories = []) {
  const used = new Set(categories.map((c) => (c.color || "").toLowerCase()));
  return SWATCHES.find((s) => !used.has(s)) || SWATCHES[categories.length % SWATCHES.length];
}

export function CategoryDot({ color, className }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("inline-block h-[8px] w-[8px] shrink-0 rounded-full", className)}
      style={{ background: color || "#8a8a99" }}
    />
  );
}

export const sumOf = (list = []) => list.reduce((sum, e) => sum + toNumber(e.amount), 0);

// "7–13 Dec 2026", "28 Nov – 4 Dec 2026", "1 Dec 2026 – 15 Jan 2027".
export function rangeText(from, to) {
  const start = toDay(from);
  const end = toDay(to);
  if (!start || !end) return "";
  if (isSameMonth(start, end)) return `${format(start, "d")}–${format(end, "d MMM yyyy")}`;
  if (isSameYear(start, end)) return `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}`;
  return `${format(start, "d MMM yyyy")} – ${format(end, "d MMM yyyy")}`;
}

// ── Budgets ──────────────────────────────────────────────────────────────────

// The periods offered for a new budget. Others (daily, fortnightly) still read fine.
export const PERIODS = [
  { value: "monthly", label: "Monthly", now: "This month", next: "Next month" },
  { value: "weekly", label: "Weekly", now: "This week", next: "Next week" },
  { value: "quarterly", label: "Quarterly", now: "This quarter", next: "Next quarter" },
  { value: "yearly", label: "Yearly", now: "This year", next: "Next year" },
  { value: "custom", label: "Custom dates" },
];

// The dates a budget covers for this period (offset 0) or the next one (1).
// Weeks run Monday to Sunday.
export function periodRange(period, offset = 0, from = new Date()) {
  let start;
  let end;
  if (period === "weekly") {
    start = addWeeks(startOfWeek(from, { weekStartsOn: 1 }), offset);
    end = addDays(start, 6);
  } else if (period === "quarterly") {
    start = addMonths(startOfQuarter(from), offset * 3);
    end = endOfQuarter(start);
  } else if (period === "yearly") {
    start = addYears(startOfYear(from), offset);
    end = endOfYear(start);
  } else {
    start = addMonths(startOfMonth(from), offset);
    end = endOfMonth(start);
  }
  return { start: isoDay(start), end: isoDay(end) };
}

// What a budget's stretch of time is called: "December 2026", "Q4 2026", "2026", "7–13 Dec 2026".
export function periodName(budget) {
  const start = toDay(budget?.start_date);
  if (!start) return "";
  if (budget.period === "monthly") return format(start, "MMMM yyyy");
  if (budget.period === "quarterly") return `Q${Math.floor(start.getMonth() / 3) + 1} ${format(start, "yyyy")}`;
  if (budget.period === "yearly") return format(start, "yyyy");
  return rangeText(budget.start_date, budget.end_date);
}

// Whether a budget is running now, still to come, or over.
export function budgetTiming(budget, today = todayIso()) {
  if (budget.start_date > today) return "upcoming";
  if (budget.end_date < today) return "ended";
  return "current";
}

export function daysLeft(budget, today = new Date()) {
  const end = toDay(budget.end_date);
  return end ? differenceInCalendarDays(end, today) + 1 : 0;
}

// Where a budget stands. The meter turns amber at 80% (when Gero sends its
// first heads-up) and red once it's over.
export function budgetState(budget) {
  const limit = toNumber(budget?.amount);
  const spent = toNumber(budget?.spent_amount);
  const used = limit > 0 ? (spent / limit) * 100 : 0;
  const over = spent > limit;
  return {
    limit,
    spent,
    left: limit - spent,
    used,
    over,
    tone: over ? "danger" : used >= 80 ? "warning" : "accent",
  };
}
