import { NavLink, Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { LayoutDashboard, PiggyBank, ReceiptText, Tag } from "lucide-react";
import { clsx } from "clsx";

import { useBudgets } from "./hooks/useExpenses";
import { budgetState, budgetTiming } from "./expenseLook";
import { focusRing } from "@/components/app";

const TABS = [
  { label: "Overview", to: "/expenses", end: true, icon: LayoutDashboard },
  { label: "All expenses", to: "/expenses/list", icon: ReceiptText },
  { label: "Budgets", to: "/expenses/budgets", icon: PiggyBank, badge: "over" },
  { label: "Categories", to: "/expenses/categories", icon: Tag },
];

export default function ExpensesLayout() {
  const { pathname } = useLocation();
  const { data: budgets = [] } = useBudgets();
  const path = pathname.replace(/\/$/, "") || "/";
  // A budget's own page has its own header; the tabs are for the lists.
  const onSection = TABS.some((t) => t.to === path);
  const over = budgets.filter((b) => budgetTiming(b) === "current" && budgetState(b).over).length;

  return (
    <div className="flex h-full flex-col font-brand">
      {onSection && (
        <div className="shrink-0">
          <nav
            aria-label="Expenses"
            className="relative mx-auto flex w-full max-w-[1320px] gap-[2px] overflow-x-auto px-[12px] [scrollbar-width:none] sm:px-[20px] lg:px-[36px]"
          >
            {TABS.map(({ label, to, end, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  clsx(
                    "relative inline-flex h-[48px] shrink-0 items-center gap-[8px] rounded-t-[8px] px-[12px] text-[14px] font-medium transition-colors",
                    isActive ? "text-night-50" : "text-night-400 hover:text-night-50",
                    focusRing,
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={clsx("h-[16px] w-[16px]", isActive ? "text-accent" : "text-night-400")} aria-hidden="true" />
                    {label}
                    {badge === "over" && over > 0 && (
                      <span className="grid h-[19px] min-w-[19px] place-items-center rounded-full bg-danger/[0.16] px-[5px] text-[11.5px] font-semibold tabular-nums text-danger-soft">
                        {over}
                        <span className="sr-only"> over budget</span>
                      </span>
                    )}
                    {isActive && (
                      <span aria-hidden="true" className="absolute inset-x-[10px] bottom-0 h-[2px] rounded-full bg-accent" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      )}

      <div className="min-h-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}

// Older addresses (/expenses/12, /expenses/categories/3) open the list with
// that expense, or filtered to that category.
export function OpenInList({ param }) {
  const { expenseId, id } = useParams();
  const value = param === "expense" ? expenseId : id;
  return <Navigate to={`/expenses/list?${param}=${encodeURIComponent(value || "")}`} replace />;
}
