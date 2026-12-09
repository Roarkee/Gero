// Small pieces shared by the Expenses pages.
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Paperclip, Repeat, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";

import { CategoryDot, SPENT_COLOR, budgetState, budgetTiming, dayText, daysLeft, periodName } from "../expenseLook";
import { Meter, STATUS, focusRing, formatMoney, plural, toNumber } from "@/components/app";

// One expense in a short list. Opens it to change.
export function ExpenseLine({ expense, onOpen }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(expense)}
        className={clsx(
          "group flex w-full items-center gap-[12px] rounded-[12px] px-[10px] py-[10px] text-left transition-colors hover:bg-fg/[0.03]",
          focusRing,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-[8px]">
            <span className="truncate text-[14px] font-medium text-night-50 group-hover:underline">{expense.title}</span>
            {expense.is_recurring && (
              <Repeat role="img" className="h-[13px] w-[13px] shrink-0 text-night-400" aria-label="Regular cost" />
            )}
          </span>
          <span className="mt-[3px] flex min-w-0 items-center gap-[6px] text-[12.5px] text-night-400">
            <CategoryDot color={expense.category_color} className="h-[6px] w-[6px]" />
            <span className="truncate">{[expense.category_name, expense.project_name].filter(Boolean).join(" · ")}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[14px] tabular-nums text-night-50">{formatMoney(expense.amount, 0)}</span>
          <span className="block text-[12px] text-night-400">{dayText(expense.date)}</span>
        </span>
      </button>
    </li>
  );
}

// Where the money went: categories ranked by what was spent, the rest folded in.
export function CategoryBreakdown({ expenses, show = 5 }) {
  const rows = useMemo(() => {
    const map = new Map();
    expenses.forEach((e) => {
      const row = map.get(e.category) || {
        id: e.category,
        name: e.category_name || "Other",
        color: e.category_color,
        amount: 0,
        count: 0,
      };
      row.amount += toNumber(e.amount);
      row.count += 1;
      map.set(e.category, row);
    });
    const sorted = [...map.values()].sort((a, b) => b.amount - a.amount);
    if (sorted.length <= show) return sorted;
    const rest = sorted.slice(show - 1);
    return [
      ...sorted.slice(0, show - 1),
      {
        id: "rest",
        name: plural(rest.length, "other category", "other categories"),
        amount: rest.reduce((s, r) => s + r.amount, 0),
        count: rest.reduce((s, r) => s + r.count, 0),
      },
    ];
  }, [expenses, show]);

  const total = rows.reduce((s, r) => s + r.amount, 0) || 1;
  const largest = rows[0]?.amount || 1;

  return (
    <ul className="space-y-[14px]">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="flex items-baseline justify-between gap-[12px] text-[13px]">
            <span className="flex min-w-0 items-center gap-[8px]">
              {row.id === "rest" ? <span className="w-[8px]" /> : <CategoryDot color={row.color} />}
              {row.id === "rest" ? (
                <span className="truncate text-night-400">{row.name}</span>
              ) : (
                <Link
                  to={`/expenses/list?category=${row.id}`}
                  className={clsx("truncate rounded-[4px] text-night-300 hover:text-night-50 hover:underline", focusRing)}
                >
                  {row.name}
                </Link>
              )}
            </span>
            <span className="shrink-0 tabular-nums text-night-50">
              {formatMoney(row.amount, 0)}
              <span className="ml-[8px] inline-block w-[34px] text-right text-[12px] text-night-400">
                {Math.round((row.amount / total) * 100)}%
              </span>
            </span>
          </div>
          <div className="ml-[16px] mt-[6px] h-[6px] overflow-hidden rounded-full bg-fg/[0.05]">
            <div className="h-full rounded-full" style={{ width: `${(row.amount / largest) * 100}%`, background: SPENT_COLOR }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// "GH₵ 320 left" or "Over by GH₵ 120", with the warning icon when over.
export function BudgetStanding({ budget, className }) {
  const s = budgetState(budget);
  return s.over ? (
    <span className={clsx("inline-flex items-center gap-[6px]", className)}>
      <TriangleAlert className="h-[0.85em] w-[0.85em] shrink-0" style={{ color: STATUS.danger }} aria-hidden="true" />
      Over by {formatMoney(-s.left, 0)}
    </span>
  ) : (
    <span className={className}>{formatMoney(s.left, 0)} left</span>
  );
}

export function timingText(budget) {
  const timing = budgetTiming(budget);
  if (timing === "upcoming") return `Starts ${dayText(budget.start_date)}`;
  if (timing === "ended") return `Ended ${dayText(budget.end_date)}`;
  const days = daysLeft(budget);
  return days === 1 ? "Last day" : `${days} days left`;
}

// A budget as a card on the Budgets page.
export function BudgetCard({ budget }) {
  const s = budgetState(budget);
  return (
    <Link
      to={`/expenses/budgets/${budget.id}`}
      className={clsx(
        "group block rounded-[20px] border border-fg/[0.06] bg-night-800 p-[18px] transition-colors hover:border-fg/[0.14] sm:p-[20px]",
        focusRing,
      )}
    >
      <div className="flex items-center justify-between gap-[12px]">
        <span className="flex min-w-0 items-center gap-[8px]">
          <CategoryDot color={budget.category_color} />
          <span className="truncate text-[14.5px] font-medium text-night-50 group-hover:underline">{budget.category_name}</span>
        </span>
        <span className="shrink-0 text-[12.5px] text-night-400">{periodName(budget)}</span>
      </div>
      <BudgetStanding budget={budget} className="mt-[14px] text-[22px] font-semibold tracking-[-0.025em] text-night-50" />
      <Meter value={s.used} tone={s.tone} label={`${budget.category_name}: ${Math.round(s.used)}% used`} className="mt-[12px]" />
      <p className="mt-[10px] flex flex-wrap justify-between gap-x-[12px] text-[12.5px] tabular-nums text-night-400">
        <span>
          {formatMoney(s.spent, 0)} of {formatMoney(s.limit, 0)}
        </span>
        <span>{timingText(budget)}</span>
      </p>
    </Link>
  );
}

// A budget as a short line, for the overview.
export function BudgetLine({ budget }) {
  const s = budgetState(budget);
  return (
    <li>
      <Link
        to={`/expenses/budgets/${budget.id}`}
        className={clsx("group block rounded-[12px] px-[10px] py-[10px] transition-colors hover:bg-fg/[0.03]", focusRing)}
      >
        <span className="flex items-center justify-between gap-[12px] text-[13.5px]">
          <span className="flex min-w-0 items-center gap-[8px]">
            <CategoryDot color={budget.category_color} />
            <span className="truncate font-medium text-night-50 group-hover:underline">{budget.category_name}</span>
          </span>
          <BudgetStanding
            budget={budget}
            className={clsx("shrink-0 tabular-nums", s.over ? "text-danger-soft" : "text-night-300")}
          />
        </span>
        <Meter
          value={s.used}
          tone={s.tone}
          label={`${budget.category_name}: ${Math.round(s.used)}% used`}
          className="ml-[16px] mt-[8px]"
          height={5}
        />
      </Link>
    </li>
  );
}

// A paperclip when a receipt link is saved.
export function ReceiptMark({ expense }) {
  if (!expense.receipt_url) return null;
  return <Paperclip role="img" className="h-[13px] w-[13px] shrink-0 text-night-400" aria-label="Has a receipt link" />;
}
