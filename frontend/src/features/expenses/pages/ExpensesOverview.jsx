import { useMemo, useState } from "react";
import { BriefcaseBusiness, PiggyBank, Plus, ReceiptText, TriangleAlert } from "lucide-react";
import { format, subMonths } from "date-fns";
import { clsx } from "clsx";

import { useBudgets, useExpenses } from "../hooks/useExpenses";
import { budgetState, budgetTiming, sumOf } from "../expenseLook";
import ExpenseModal from "../components/ExpenseModal";
import BudgetModal from "../components/BudgetModal";
import SpendingChart from "../components/SpendingChart";
import { BudgetLine, CategoryBreakdown, ExpenseLine } from "../components/parts";
import { Button, EmptyState, Page, PageHeader, Panel, PanelLink, Stat, focusRing, formatMoney, plural } from "@/components/app";

const STEPS = [
  { icon: ReceiptText, title: "Log a cost", text: "Software, data, transport: anything you pay for to do the work." },
  { icon: BriefcaseBusiness, title: "Link it to a project", text: "It counts against that project's profit." },
  { icon: PiggyBank, title: "Set a budget", text: "Get a heads-up at 80% of it, and if you go over." },
];

function FirstExpense({ onLog }) {
  return (
    <div className="mt-[28px] rounded-[24px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[36px]">
      <div className="max-w-[540px]">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-night-50">See where your money goes</h2>
        <p className="mt-[6px] text-[14px] leading-[21px] text-night-300">
          Log what you spend on your work. Gero adds it up by month and by category, and takes it off each project's profit.
        </p>
      </div>
      <ol className="mt-[24px] grid gap-[12px] md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-[16px] border border-fg/[0.06] bg-night-900/60 p-[16px]">
            <span className="flex items-center gap-[10px]">
              <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-fg/[0.05] text-night-50">
                <step.icon className="h-[15px] w-[15px]" aria-hidden="true" />
              </span>
              <span className="font-brand-mono text-[12px] text-night-400">0{i + 1}</span>
            </span>
            <p className="mt-[12px] text-[14px] font-medium text-night-50">{step.title}</p>
            <p className="mt-[3px] text-[13px] leading-[19px] text-night-400">{step.text}</p>
          </li>
        ))}
      </ol>
      <Button variant="primary" className="mt-[24px]" onClick={onLog}>
        <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
        Log your first expense
      </Button>
    </div>
  );
}

const RANGES = [
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
];

function RangeToggle({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Show" className="flex shrink-0 rounded-full bg-fg/[0.05] p-[3px]">
      {RANGES.map((r) => (
        <button
          key={r.id}
          type="button"
          role="radio"
          aria-checked={value === r.id}
          onClick={() => onChange(r.id)}
          className={clsx(
            "h-[26px] rounded-full px-[10px] text-[12.5px] font-medium transition-colors",
            value === r.id ? "bg-fg/[0.1] text-night-50" : "text-night-400 hover:text-night-50",
            focusRing,
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

export default function ExpensesOverview() {
  const { data: expenses = [], isLoading, isError, refetch } = useExpenses();
  const { data: budgets = [] } = useBudgets();
  const [logging, setLogging] = useState(false);
  const [editing, setEditing] = useState(null);
  const [budgeting, setBudgeting] = useState(false);
  const [range, setRange] = useState("month");

  const view = useMemo(() => {
    const now = new Date();
    const thisMonth = format(now, "yyyy-MM");
    const lastMonthDate = subMonths(now, 1);
    const lastMonth = format(lastMonthDate, "yyyy-MM");
    const thisYear = format(now, "yyyy");
    const inMonth = expenses.filter((e) => e.date?.startsWith(thisMonth));
    const inLastMonth = expenses.filter((e) => e.date?.startsWith(lastMonth));
    const inYear = expenses.filter((e) => e.date?.startsWith(thisYear));
    const current = budgets
      .filter((b) => budgetTiming(b) === "current")
      .map((b) => ({ budget: b, state: budgetState(b) }))
      .sort((a, b) => b.state.used - a.state.used);
    return {
      inMonth,
      inYear,
      monthTotal: sumOf(inMonth),
      lastMonthTotal: sumOf(inLastMonth),
      lastMonthName: format(lastMonthDate, "MMMM"),
      yearTotal: sumOf(inYear),
      current,
      over: current.filter((c) => c.state.over),
      near: current.filter((c) => !c.state.over && c.state.used >= 80),
    };
  }, [expenses, budgets]);

  const logButton = (
    <Button variant="primary" onClick={() => setLogging(true)}>
      <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
      Log expense
    </Button>
  );

  const budgetNote = view.over.length ? (
    <span className="inline-flex items-center gap-[6px] text-danger-soft">
      <TriangleAlert className="h-[13px] w-[13px] shrink-0" aria-hidden="true" />
      {view.over.map((c) => c.budget.category_name).join(", ")} {view.over.length === 1 ? "is" : "are"} over
    </span>
  ) : view.near.length ? (
    <span className="text-warning-soft">
      {view.near[0].budget.category_name} is at {Math.round(view.near[0].state.used)}%
    </span>
  ) : (
    "Everything's under its limit"
  );

  const shown = range === "month" ? view.inMonth : view.inYear;

  return (
    <Page>
      <PageHeader title="Expenses" description="What you spend to do your work, and where it goes." actions={logButton} />

      {isError ? (
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState
            icon={TriangleAlert}
            title="Couldn't load your expenses"
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : isLoading ? (
        <div className="mt-[28px] space-y-[16px]">
          <div className="grid gap-[12px] sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[118px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
            ))}
          </div>
          <div className="h-[330px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
        </div>
      ) : expenses.length === 0 ? (
        <FirstExpense onLog={() => setLogging(true)} />
      ) : (
        <>
          <div className="mt-[28px] grid gap-[12px] sm:grid-cols-3">
            <Stat
              label="Spent this month"
              value={formatMoney(view.monthTotal, 0)}
              note={
                view.lastMonthTotal > 0
                  ? `${formatMoney(view.lastMonthTotal, 0)} in ${view.lastMonthName}`
                  : `${plural(view.inMonth.length, "expense")} so far`
              }
            />
            <Stat
              label="Spent this year"
              value={formatMoney(view.yearTotal, 0)}
              note={`${plural(view.inYear.length, "expense")} since 1 January`}
            />
            {view.current.length ? (
              <Stat
                label="Budgets"
                value={`${view.current.length - view.over.length} of ${view.current.length}`}
                unit="on track"
                note={budgetNote}
              />
            ) : (
              <Stat
                label="Budgets"
                value="None set"
                valueClassName="text-night-300"
                note={
                  <button
                    type="button"
                    onClick={() => setBudgeting(true)}
                    className={clsx("rounded-[4px] font-medium text-accent hover:underline", focusRing)}
                  >
                    Set a spending limit
                  </button>
                }
              />
            )}
          </div>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Panel title="Spending by month" description="The last 6 months">
              <SpendingChart expenses={expenses} />
            </Panel>
            <Panel
              title="Where it went"
              description={`${formatMoney(sumOf(shown), 0)} ${range === "month" ? "this month" : "this year"}`}
              action={<RangeToggle value={range} onChange={setRange} />}
            >
              {shown.length ? (
                <CategoryBreakdown expenses={shown} />
              ) : (
                <EmptyState
                  icon={ReceiptText}
                  title={range === "month" ? "Nothing logged this month yet" : "Nothing logged this year yet"}
                  className="py-[24px]"
                  action={
                    range === "month" && view.inYear.length ? (
                      <Button size="sm" variant="secondary" onClick={() => setRange("year")}>
                        See this year
                      </Button>
                    ) : null
                  }
                />
              )}
            </Panel>
          </div>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-2">
            <Panel title="Recent" action={<PanelLink to="/expenses/list">All expenses</PanelLink>}>
              <ul className="-mx-[10px] -my-[6px]">
                {expenses.slice(0, 6).map((e) => (
                  <ExpenseLine key={e.id} expense={e} onOpen={setEditing} />
                ))}
              </ul>
            </Panel>
            <Panel
              title="Budgets"
              description={view.current.length ? "Running now" : null}
              action={view.current.length ? <PanelLink to="/expenses/budgets">All budgets</PanelLink> : null}
            >
              {view.current.length ? (
                <ul className="-mx-[10px] -my-[6px]">
                  {view.current.slice(0, 5).map(({ budget }) => (
                    <BudgetLine key={budget.id} budget={budget} />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={PiggyBank}
                  title="No budgets running"
                  className="py-[24px]"
                  action={
                    <Button variant="secondary" onClick={() => setBudgeting(true)}>
                      <Plus className="h-[15px] w-[15px]" aria-hidden="true" />
                      Set a budget
                    </Button>
                  }
                >
                  Pick a category and the most you want to spend on it each month.
                </EmptyState>
              )}
            </Panel>
          </div>
        </>
      )}

      {logging && <ExpenseModal open onClose={() => setLogging(false)} />}
      {editing && <ExpenseModal open expense={editing} onClose={() => setEditing(null)} />}
      {budgeting && <BudgetModal open onClose={() => setBudgeting(false)} />}
    </Page>
  );
}
