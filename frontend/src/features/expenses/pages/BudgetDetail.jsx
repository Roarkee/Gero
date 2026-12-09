import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, PiggyBank, Plus, RotateCcw, SearchX, Trash2, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useBudget, useDeleteBudget, useExpenses } from "../hooks/useExpenses";
import {
  CategoryDot,
  PERIODS,
  dayText,
  budgetState,
  budgetTiming,
  daysLeft,
  periodName,
  periodRange,
  rangeText,
  sumOf,
} from "../expenseLook";
import BudgetModal from "../components/BudgetModal";
import ExpenseModal from "../components/ExpenseModal";
import { BudgetStanding, ExpenseLine } from "../components/parts";
import { errorText } from "../api/expenses.api";
import { Button, EmptyState, Meter, Modal, Page, Panel, Spinner, focusRing, formatMoney, plural } from "@/components/app";

function BackLink() {
  return (
    <Link
      to="/expenses/budgets"
      className={clsx(
        "inline-flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-400 transition-colors hover:text-night-50",
        focusRing,
      )}
    >
      <ArrowLeft className="h-[14px] w-[14px]" aria-hidden="true" />
      Budgets
    </Link>
  );
}

function Figure({ label, children, note }) {
  return (
    <div>
      <dt className="text-[12.5px] text-night-400">{label}</dt>
      <dd className="mt-[6px] text-[18px] font-semibold tabular-nums text-night-50">{children}</dd>
      {note && <dd className="mt-[2px] text-[12.5px] text-night-400">{note}</dd>}
    </div>
  );
}

export default function BudgetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: budget, isLoading, isError, error, refetch } = useBudget(id);
  const { data: expenses = [], isLoading: expensesLoading } = useExpenses(
    budget ? { category: budget.category, date_after: budget.start_date, date_before: budget.end_date } : {},
    { enabled: !!budget },
  );
  const deleteBudget = useDeleteBudget();
  const [editing, setEditing] = useState(false);
  const [again, setAgain] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [logging, setLogging] = useState(false);
  const [openExpense, setOpenExpense] = useState(null);

  if (isLoading) {
    return (
      <Page>
        <BackLink />
        <div className="mt-[24px] h-[44px] w-[280px] rounded-[12px] bg-fg/[0.04] motion-safe:animate-pulse" />
        <div className="mt-[28px] h-[220px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
      </Page>
    );
  }

  if (isError || !budget) {
    const missing = error?.response?.status === 404;
    return (
      <Page>
        <BackLink />
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState
            icon={missing ? SearchX : TriangleAlert}
            title={missing ? "This budget isn't here" : "Couldn't load this budget"}
            action={
              missing ? null : (
                <Button variant="secondary" onClick={() => refetch()}>
                  Try again
                </Button>
              )
            }
          >
            {missing ? "It may have been deleted." : null}
          </EmptyState>
        </div>
      </Page>
    );
  }

  const s = budgetState(budget);
  const timing = budgetTiming(budget);
  const days = daysLeft(budget);
  const period = PERIODS.find((p) => p.value === budget.period);
  const canRepeat = timing === "ended" && period && budget.period !== "custom";
  const nowRange = canRepeat ? periodRange(budget.period, 0) : null;
  const category = { id: budget.category, name: budget.category_name, color: budget.category_color };

  const remove = async () => {
    try {
      await deleteBudget.mutateAsync(budget.id);
      toast.success("Budget deleted");
      navigate("/expenses/budgets");
    } catch (err) {
      toast.error(errorText(err, "Couldn't delete the budget"));
    }
  };

  return (
    <Page>
      <BackLink />

      <div className="mt-[18px] flex flex-col gap-[18px] md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-[8px] text-[13px] text-night-400">
            <CategoryDot color={budget.category_color} />
            {period?.label || "Custom"} budget
          </p>
          <h1 className="mt-[8px] text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] text-night-50 sm:text-[36px]">
            {budget.category_name}
          </h1>
          <p className="mt-[8px] text-[15px] text-night-300">
            {periodName(budget)}
            {budget.period !== "custom" && budget.period !== "weekly" && (
              <span className="text-night-400"> · {rangeText(budget.start_date, budget.end_date)}</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <Button variant="danger-ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
            Delete
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Change limit
          </Button>
        </div>
      </div>

      {canRepeat && (
        <div className="mt-[24px] flex flex-col gap-[12px] rounded-[16px] border border-fg/[0.06] bg-night-800 px-[18px] py-[14px] sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13.5px] text-night-300">
            This budget has ended. Budgets cover one stretch of time, so set it again to keep counting.
          </p>
          <Button size="sm" variant="secondary" onClick={() => setAgain(true)}>
            <RotateCcw className="h-[13px] w-[13px]" aria-hidden="true" />
            Set again for {rangeText(nowRange.start, nowRange.end)}
          </Button>
        </div>
      )}

      <Panel className="mt-[24px]">
        <BudgetStanding budget={budget} className="text-[34px] font-semibold leading-none tracking-[-0.035em] text-night-50" />
        <p className="mt-[10px] text-[14px] text-night-300">
          {Math.round(s.used)}% of {formatMoney(s.limit, 0)} used
          {timing === "current" && ` · ${days === 1 ? "last day" : `${days} days to go`}`}
        </p>
        <Meter
          value={s.used}
          tone={s.tone}
          label={`${Math.round(s.used)}% of the budget used`}
          height={10}
          className="mt-[16px]"
        />
        <dl className="mt-[20px] grid grid-cols-2 gap-[16px] sm:grid-cols-3">
          <Figure label="Spent" note={plural(expenses.length, "expense")}>
            {formatMoney(s.spent, 0)}
          </Figure>
          <Figure label="Limit">{formatMoney(s.limit, 0)}</Figure>
          <Figure
            label={timing === "upcoming" ? "Starts" : timing === "ended" ? "Ended" : "Days left"}
            note={timing === "current" ? `Ends ${dayText(budget.end_date)}` : null}
          >
            {timing === "current" ? days : dayText(timing === "upcoming" ? budget.start_date : budget.end_date)}
          </Figure>
        </dl>
      </Panel>

      <Panel
        className="mt-[16px]"
        title="What counted"
        description={`${budget.category_name} expenses dated ${rangeText(budget.start_date, budget.end_date)}`}
        action={
          <Button size="sm" variant="secondary" onClick={() => setLogging(true)}>
            <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
            Log expense
          </Button>
        }
      >
        {expensesLoading ? (
          <div className="space-y-[8px]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[52px] rounded-[12px] bg-fg/[0.04] motion-safe:animate-pulse" />
            ))}
          </div>
        ) : expenses.length ? (
          <>
            <ul className="-mx-[10px] -my-[6px]">
              {expenses.map((e) => (
                <ExpenseLine key={e.id} expense={e} onOpen={setOpenExpense} />
              ))}
            </ul>
            <p className="mt-[14px] text-[12.5px] tabular-nums text-night-400">
              {plural(expenses.length, "expense")} · {formatMoney(sumOf(expenses))}
            </p>
          </>
        ) : (
          <EmptyState icon={PiggyBank} title={`No ${budget.category_name} expenses in this budget yet`} className="py-[24px]">
            Expenses you log in this category, dated inside the budget, count toward it.
          </EmptyState>
        )}
      </Panel>

      {editing && <BudgetModal open budget={budget} onClose={() => setEditing(false)} />}
      {again && (
        <BudgetModal
          open
          preset={budget}
          onClose={() => setAgain(false)}
          onSaved={(b) => navigate(`/expenses/budgets/${b.id}`)}
        />
      )}
      {logging && <ExpenseModal open defaults={{ category }} onClose={() => setLogging(false)} />}
      {openExpense && <ExpenseModal open expense={openExpense} onClose={() => setOpenExpense(null)} />}

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        icon={Trash2}
        tone="danger"
        size="sm"
        title={`Delete the ${budget.category_name} budget?`}
        description="Your expenses stay as they are. You just won't see them counted against this limit."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} disabled={deleteBudget.isPending}>
              {deleteBudget.isPending && <Spinner />}
              Delete budget
            </Button>
          </>
        }
      />
    </Page>
  );
}
