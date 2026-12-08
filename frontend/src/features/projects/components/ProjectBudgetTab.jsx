import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Pencil, Plus, Receipt, TriangleAlert, Wallet } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useProjects } from "../hooks/useProjects";
import { useProjectIntelligence } from "../hooks/useProjectIntelligence";
import { useCreateExpense, useDeleteExpense, useExpenseCategories, useExpenses } from "../../../api/queries/useExpenses";
import TabBody from "./TabBody";
import {
  Button,
  EmptyState,
  Eyebrow,
  Field,
  Modal,
  Panel,
  STATUS,
  Select,
  Spinner,
  focusRing,
  formatMinutes,
  formatMoney,
  MoneyInput,
  inputClass,
  plural,
  toNumber,
} from "@/components/app";

// Series colours, the same pair the dashboard uses for earned and spent.
const TIME_COLOR = "#6199f6";
const EXPENSE_COLOR = "#e76624";

function BudgetEditor({ project, onDone }) {
  const { updateProject } = useProjects();
  const [value, setValue] = useState(project.budget ?? "");

  const save = async (e) => {
    e.preventDefault();
    const amount = parseFloat(value);
    if (!Number.isFinite(amount) || amount <= 0) return toast.error("Enter an amount above zero");
    try {
      await updateProject.mutateAsync({ id: project.id, budget: amount.toFixed(2) });
      toast.success("Budget saved");
      onDone();
    } catch {
      toast.error("Couldn't save the budget");
    }
  };

  return (
    <form onSubmit={save} className="flex flex-wrap items-center gap-[8px]">
      <MoneyInput id="budget-amount" value={value} onChange={(e) => setValue(e.target.value)} autoFocus className="w-[220px]" />
      <Button type="submit" variant="primary" disabled={updateProject.isPending}>
        {updateProject.isPending && <Spinner />}
        Save
      </Button>
      <Button variant="ghost" onClick={onDone}>
        Cancel
      </Button>
    </form>
  );
}

function BudgetCard({ project, budget, profitability, expenseCount }) {
  const { updateProject } = useProjects();
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const limit = toNumber(budget.budget ?? project.budget);
  const labour = toNumber(profitability.labor_cost);
  const spentOnExpenses = toNumber(profitability.expenses);
  const spent = toNumber(budget.total_cost) || labour + spentOnExpenses;
  const left = limit - spent;
  const over = left < 0;
  const used = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  const rate = toNumber(project.hourly_rate);

  // When over, the bar is drawn against what's been spent and a tick marks the budget.
  const scale = Math.max(limit, spent) || 1;
  const segments = [
    { key: "time", value: labour, color: TIME_COLOR },
    { key: "expenses", value: spentOnExpenses, color: EXPENSE_COLOR },
  ].filter((s) => s.value > 0);

  const remove = async () => {
    try {
      await updateProject.mutateAsync({ id: project.id, budget: null });
      toast.success("Budget removed");
      setConfirmRemove(false);
    } catch {
      toast.error("Couldn't remove the budget");
    }
  };

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="min-w-0">
          <Eyebrow>Budget</Eyebrow>
          {editing ? (
            <div className="mt-[12px]">
              <BudgetEditor project={project} onDone={() => setEditing(false)} />
            </div>
          ) : (
            <p className="mt-[10px] text-[34px] font-semibold leading-none tracking-[-0.035em] text-night-50">
              {formatMoney(limit, 0)}
            </p>
          )}
        </div>
        {!editing && (
          <div className="flex items-center gap-[4px]">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
              <Pencil className="h-[13px] w-[13px]" aria-hidden="true" />
              Change
            </Button>
            <Button size="sm" variant="danger-ghost" onClick={() => setConfirmRemove(true)}>
              Remove
            </Button>
          </div>
        )}
      </div>

      <p className="mt-[14px] flex flex-wrap items-center gap-x-[8px] text-[14px] text-night-300">
        {over ? (
          <>
            <TriangleAlert className="h-[15px] w-[15px]" style={{ color: STATUS.warning }} aria-hidden="true" />
            <span className="font-medium text-night-50">Over by {formatMoney(-left, 0)}</span>
            <span>· {used}% of the budget</span>
          </>
        ) : (
          <>
            <span className="font-medium text-night-50">{formatMoney(left, 0)} left</span>
            <span>· {used}% used</span>
          </>
        )}
      </p>

      <div className="relative mt-[14px]">
        <div
          role="img"
          aria-label={`Spent ${formatMoney(spent, 0)} of ${formatMoney(limit, 0)}: ${formatMoney(labour, 0)} of your time and ${formatMoney(spentOnExpenses, 0)} in expenses.`}
          className="flex h-[12px] gap-[2px] overflow-hidden rounded-full bg-white/[0.06]"
        >
          {segments.map((s) => (
            <div key={s.key} className="h-full first:rounded-l-full last:rounded-r-[4px]" style={{ width: `${(s.value / scale) * 100}%`, background: s.color }} />
          ))}
        </div>
        {over && (
          <span
            aria-hidden="true"
            className="absolute -bottom-[4px] -top-[4px] w-[2px] rounded-full bg-night-50"
            style={{ left: `calc(${(limit / scale) * 100}% - 1px)` }}
          />
        )}
      </div>

      <dl className="mt-[20px] grid gap-[16px] sm:grid-cols-3">
        <div>
          <dt className="flex items-center gap-[8px] text-[13px] text-night-300">
            <span aria-hidden="true" className="h-[8px] w-[8px] rounded-[2px]" style={{ background: TIME_COLOR }} />
            Your time
          </dt>
          <dd className="mt-[6px] text-[18px] font-semibold tabular-nums text-night-50">{formatMoney(labour, 0)}</dd>
          <dd className="mt-[2px] text-[12.5px] text-night-400">
            {rate > 0 ? `${formatMinutes((labour / rate) * 60)} at ${formatMoney(rate)} an hour` : "Set an hourly rate to count it"}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-[8px] text-[13px] text-night-300">
            <span aria-hidden="true" className="h-[8px] w-[8px] rounded-[2px]" style={{ background: EXPENSE_COLOR }} />
            Expenses
          </dt>
          <dd className="mt-[6px] text-[18px] font-semibold tabular-nums text-night-50">{formatMoney(spentOnExpenses, 0)}</dd>
          <dd className="mt-[2px] text-[12.5px] text-night-400">{plural(expenseCount, "expense")}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-[8px] text-[13px] text-night-300">
            <span aria-hidden="true" className="h-[8px] w-[8px] rounded-[2px] bg-white/[0.12]" />
            {over ? "Over budget" : "Left"}
          </dt>
          <dd className="mt-[6px] text-[18px] font-semibold tabular-nums text-night-50">{formatMoney(Math.abs(left), 0)}</dd>
          <dd className="mt-[2px] text-[12.5px] text-night-400">Of {formatMoney(limit, 0)}</dd>
        </div>
      </dl>

      <Modal
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        icon={Wallet}
        size="sm"
        title="Remove the budget?"
        description="Your time and expenses stay recorded. You just won't see them against a limit."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmRemove(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} disabled={updateProject.isPending}>
              {updateProject.isPending && <Spinner />}
              Remove budget
            </Button>
          </>
        }
      />
    </Panel>
  );
}

function NoBudget({ project }) {
  const [editing, setEditing] = useState(false);
  return (
    <Panel>
      <div className="flex flex-col gap-[16px] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-[14px]">
          <span className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-full bg-white/[0.05]">
            <Wallet className="h-[18px] w-[18px] text-night-300" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[15px] font-medium text-night-50">No budget yet</p>
            <p className="mt-[3px] max-w-[440px] text-[13.5px] leading-[20px] text-night-400">
              Set one to see your time and expenses add up against it.
            </p>
          </div>
        </div>
        {editing ? (
          <BudgetEditor project={project} onDone={() => setEditing(false)} />
        ) : (
          <Button variant="primary" onClick={() => setEditing(true)}>
            <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
            Set a budget
          </Button>
        )}
      </div>
    </Panel>
  );
}

function AddExpenseModal({ open, onClose, project, categories }) {
  const createExpense = useCreateExpense();
  const blank = { title: "", amount: "", date: format(new Date(), "yyyy-MM-dd"), category: "" };
  const [form, setForm] = useState(blank);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const valid = form.title.trim() && toNumber(form.amount) > 0 && form.date && form.category;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    try {
      await createExpense.mutateAsync({
        title: form.title.trim(),
        amount: toNumber(form.amount).toFixed(2),
        date: form.date,
        category: Number(form.category),
        project: project.id,
      });
      toast.success("Expense added");
      setForm(blank);
      onClose();
    } catch {
      toast.error("Couldn't add the expense");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Receipt}
      title="Add an expense"
      description={`Something you paid for on ${project.name}.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="add-expense-form" disabled={!valid || createExpense.isPending}>
            {createExpense.isPending && <Spinner />}
            Add expense
          </Button>
        </>
      }
    >
      <form id="add-expense-form" onSubmit={submit} className="space-y-[16px]">
        <Field label="What it was" htmlFor="expense-title">
          <input
            id="expense-title"
            autoFocus
            value={form.title}
            onChange={set("title")}
            placeholder="e.g. Stock photos"
            className={inputClass}
          />
        </Field>
        <div className="grid grid-cols-2 gap-[10px]">
          <Field label="Amount" htmlFor="expense-amount">
            <MoneyInput id="expense-amount" value={form.amount} onChange={set("amount")} />
          </Field>
          <Field label="Date" htmlFor="expense-date">
            <input id="expense-date" type="date" value={form.date} onChange={set("date")} className={inputClass} />
          </Field>
        </div>
        <Field
          label="Category"
          htmlFor="expense-category"
          hint={
            categories.length === 0 ? (
              <>
                You have no categories yet.{" "}
                <Link to="/expenses" className="text-accent hover:underline">
                  Add one in Expenses
                </Link>
                .
              </>
            ) : null
          }
        >
          <Select id="expense-category" value={form.category} onChange={set("category")} disabled={!categories.length}>
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}

function ExpenseRow({ expense, categoryName }) {
  const deleteExpense = useDeleteExpense();
  const [confirming, setConfirming] = useState(false);

  const remove = () => {
    if (!confirming) return setConfirming(true);
    deleteExpense.mutate(expense.id, {
      onSuccess: () => toast.success("Expense deleted"),
      onError: () => toast.error("Couldn't delete the expense"),
    });
  };

  return (
    <li className="group flex items-center gap-[12px] px-[20px] py-[12px] sm:px-[24px]">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium text-night-50">{expense.title}</p>
        <p className="mt-[2px] text-[12.5px] text-night-400">
          {[categoryName, format(new Date(expense.date), "d MMM yyyy")].filter(Boolean).join(" · ")}
        </p>
      </div>
      <span className="shrink-0 text-[14px] font-medium tabular-nums text-night-50">{formatMoney(expense.amount)}</span>
      <button
        type="button"
        onClick={remove}
        onBlur={() => setConfirming(false)}
        className={clsx(
          "h-[28px] shrink-0 rounded-[8px] px-[8px] text-[12.5px] transition-[opacity,color,background-color] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
          confirming ? "bg-[#f87171]/10 text-[#fca5a5] opacity-100" : "text-night-400 opacity-0 hover:text-[#fca5a5]",
          focusRing,
        )}
      >
        {confirming ? "Delete?" : "Delete"}
        <span className="sr-only"> {expense.title}</span>
      </button>
    </li>
  );
}

export default function ProjectBudgetTab({ project }) {
  const { budgetQuery, profitabilityQuery } = useProjectIntelligence(project.id);
  const { data: expenses = [], isLoading: expensesLoading } = useExpenses(project.id);
  const { data: categories = [] } = useExpenseCategories();
  const [adding, setAdding] = useState(false);

  const hasBudget = project.budget !== null && project.budget !== undefined && toNumber(project.budget) > 0;
  const categoryName = (id) => categories.find((c) => c.id === id)?.name;

  const byCategory = useMemo(() => {
    const map = new Map();
    expenses.forEach((e) => {
      const name = categories.find((c) => c.id === e.category)?.name || "Other";
      map.set(name, (map.get(name) || 0) + toNumber(e.amount));
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [expenses, categories]);
  const largest = byCategory[0]?.[1] || 1;

  return (
    <TabBody className="space-y-[16px]">
      {hasBudget ? (
        budgetQuery.isLoading || profitabilityQuery.isLoading ? (
          <div className="h-[262px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />
        ) : (
          <BudgetCard
            project={project}
            budget={budgetQuery.data || {}}
            profitability={profitabilityQuery.data || {}}
            expenseCount={expenses.length}
          />
        )
      ) : (
        <NoBudget project={project} />
      )}

      <div className="grid gap-[16px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start">
        <section className="min-w-0 overflow-hidden rounded-[20px] border border-white/[0.06] bg-night-800">
          <header className="flex items-center justify-between gap-[12px] px-[20px] py-[16px] sm:px-[24px]">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-night-50">Expenses</h2>
              {expenses.length > 0 && (
                <p className="mt-[2px] text-[13px] text-night-400">
                  {formatMoney(expenses.reduce((a, e) => a + toNumber(e.amount), 0))} in all
                </p>
              )}
            </div>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
              Add expense
            </Button>
          </header>
          {expensesLoading ? (
            <div className="space-y-[8px] px-[24px] pb-[24px]">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[44px] rounded-[10px] bg-white/[0.04] motion-safe:animate-pulse" />
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <EmptyState icon={Receipt} title="No expenses on this project" className="pb-[40px] pt-[20px]">
              Software, travel, printing: anything you pay for to get the work done.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-white/[0.05] border-t border-white/[0.05]">
              {expenses.map((expense) => (
                <ExpenseRow key={expense.id} expense={expense} categoryName={categoryName(expense.category)} />
              ))}
            </ul>
          )}
        </section>

        {byCategory.length > 0 && (
          <Panel title="By category">
            <ul className="space-y-[14px]">
              {byCategory.map(([name, amount]) => (
                <li key={name}>
                  <div className="flex items-baseline justify-between gap-[12px] text-[13px]">
                    <span className="min-w-0 truncate text-night-300">{name}</span>
                    <span className="shrink-0 tabular-nums text-night-50">{formatMoney(amount, 0)}</span>
                  </div>
                  <div className="mt-[6px] h-[6px] overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full rounded-full" style={{ width: `${(amount / largest) * 100}%`, background: EXPENSE_COLOR }} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      <AddExpenseModal open={adding} onClose={() => setAdding(false)} project={project} categories={categories} />
    </TabBody>
  );
}
