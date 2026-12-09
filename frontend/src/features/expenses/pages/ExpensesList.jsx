import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, ReceiptText, Repeat, Search, TriangleAlert } from "lucide-react";
import { format, subMonths } from "date-fns";
import { clsx } from "clsx";

import { useCategories, useExpenses } from "../hooks/useExpenses";
import { CategoryDot, dayText, sumOf, toDay } from "../expenseLook";
import ExpenseModal from "../components/ExpenseModal";
import { ReceiptMark } from "../components/parts";
import {
  Button,
  EmptyState,
  Page,
  PageHeader,
  Select,
  focusRing,
  formatMoney,
  inputClass,
  plural,
  toNumber,
} from "@/components/app";

const now = () => new Date();
const PERIODS = [
  { id: "all", label: "All time", test: () => true },
  { id: "month", label: "This month", test: (e) => e.date?.startsWith(format(now(), "yyyy-MM")) },
  { id: "last", label: "Last month", test: (e) => e.date?.startsWith(format(subMonths(now(), 1), "yyyy-MM")) },
  { id: "year", label: "This year", test: (e) => e.date?.startsWith(format(now(), "yyyy")) },
];

const time = (v) => toDay(v)?.getTime() || 0;
const SORTS = {
  newest: { label: "Newest first", fn: (a, b) => time(b.date) - time(a.date) || b.id - a.id },
  oldest: { label: "Oldest first", fn: (a, b) => time(a.date) - time(b.date) || a.id - b.id },
  amount: { label: "Largest amount", fn: (a, b) => toNumber(b.amount) - toNumber(a.amount) },
};

function ExpenseTable({ expenses, onOpen }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
      <table className="w-full table-fixed text-left">
        <thead>
          <tr className="border-b border-fg/[0.06] text-[12px] text-night-400">
            <th scope="col" className="px-[16px] py-[12px] font-medium sm:px-[20px]">
              Expense
            </th>
            <th scope="col" className="hidden w-[180px] px-[12px] py-[12px] font-medium sm:table-cell">
              Category
            </th>
            <th scope="col" className="hidden w-[200px] px-[12px] py-[12px] font-medium lg:table-cell">
              Project
            </th>
            <th scope="col" className="hidden w-[110px] px-[12px] py-[12px] font-medium md:table-cell">
              Date
            </th>
            <th scope="col" className="w-[112px] px-[16px] py-[12px] text-right font-medium sm:w-[140px] sm:px-[20px]">
              Amount
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-fg/[0.05]">
          {expenses.map((e) => (
            <tr key={e.id} className="group transition-colors hover:bg-fg/[0.025]">
              <td className="px-[16px] py-[12px] sm:px-[20px]">
                <button
                  type="button"
                  onClick={() => onOpen(e)}
                  className={clsx("flex w-full min-w-0 items-center gap-[8px] rounded-[6px] text-left", focusRing)}
                >
                  <span className="truncate text-[14.5px] font-medium text-night-50 group-hover:underline">{e.title}</span>
                  {e.is_recurring && (
                    <Repeat role="img" className="h-[13px] w-[13px] shrink-0 text-night-400" aria-label="Regular cost" />
                  )}
                  <ReceiptMark expense={e} />
                </button>
                {/* Phones hide the other columns, so the date and category ride here. */}
                <span className="mt-[3px] flex min-w-0 items-center gap-[6px] text-[12.5px] text-night-400 md:hidden">
                  <span className="shrink-0">{dayText(e.date)}</span>
                  <span className="flex min-w-0 items-center gap-[6px] sm:hidden">
                    · <CategoryDot color={e.category_color} className="h-[6px] w-[6px]" />
                    <span className="truncate">{e.category_name}</span>
                  </span>
                </span>
              </td>
              <td className="hidden px-[12px] py-[12px] sm:table-cell">
                <span className="flex min-w-0 items-center gap-[8px] text-[13px] text-night-300">
                  <CategoryDot color={e.category_color} />
                  <span className="truncate">{e.category_name}</span>
                </span>
              </td>
              <td className="hidden truncate px-[12px] py-[12px] text-[13px] text-night-300 lg:table-cell">
                {e.project_name || <span className="text-night-400">—</span>}
              </td>
              <td className="hidden px-[12px] py-[12px] text-[13px] text-night-300 md:table-cell">{dayText(e.date)}</td>
              <td className="px-[16px] py-[12px] text-right align-top text-[14px] tabular-nums text-night-50 sm:px-[20px] sm:align-middle">
                {formatMoney(e.amount, 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ExpensesList() {
  const { data: expenses = [], isLoading, isError, refetch } = useExpenses();
  const { data: categories = [] } = useCategories();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");

  // Filters live in the address, so a link can open the list already filtered.
  const setParam = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null || value === "" || value === undefined) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const period = PERIODS.some((p) => p.id === params.get("show")) ? params.get("show") : "all";
  const category = params.get("category") || "";
  const project = params.get("project") || "";
  const openId = params.get("expense");
  const logging = params.get("log") === "1";
  const editing = openId ? expenses.find((e) => String(e.id) === openId) : null;

  const projects = useMemo(() => {
    const seen = new Map();
    expenses.forEach((e) => e.project && seen.set(String(e.project), e.project_name || "Project"));
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [expenses]);

  // Counts for each period, within the other filters.
  const scoped = useMemo(
    () =>
      expenses.filter((e) => {
        if (category && String(e.category) !== category) return false;
        if (project === "none" && e.project) return false;
        if (project && project !== "none" && String(e.project) !== project) return false;
        return true;
      }),
    [expenses, category, project],
  );
  const counts = useMemo(() => Object.fromEntries(PERIODS.map((p) => [p.id, scoped.filter(p.test).length])), [scoped]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const test = PERIODS.find((p) => p.id === period).test;
    return scoped
      .filter(
        (e) =>
          test(e) &&
          (!q || [e.title, e.description, e.category_name, e.project_name].some((v) => (v || "").toLowerCase().includes(q))),
      )
      .sort(SORTS[sort].fn);
  }, [scoped, search, period, sort]);

  const filtered = period !== "all" || category || project || search.trim();
  const categoryName = categories.find((c) => String(c.id) === category)?.name;

  const logButton = (
    <Button variant="primary" onClick={() => setParam("log", "1")}>
      <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
      Log expense
    </Button>
  );

  return (
    <Page>
      <PageHeader
        title="All expenses"
        description={
          isLoading
            ? "Loading your expenses…"
            : `${plural(expenses.length, "expense")}, ${formatMoney(sumOf(expenses), 0)} in all.`
        }
        actions={logButton}
      />

      <div className="mt-[28px] flex flex-wrap items-center gap-[12px]">
        <div className="relative order-1 min-w-0 flex-1 sm:w-[260px] sm:flex-none">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-night-400"
          />
          <input
            type="search"
            aria-label="Search expenses"
            placeholder="Search expenses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={clsx(inputClass, "pl-[36px]")}
          />
        </div>

        <div
          role="group"
          aria-label="When"
          className="relative order-3 -mx-[2px] flex min-w-0 basis-full gap-[4px] overflow-x-auto px-[2px] [scrollbar-width:none]"
        >
          {PERIODS.map((p) => {
            const selected = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setParam("show", p.id === "all" ? null : p.id)}
                className={clsx(
                  "inline-flex h-[36px] shrink-0 items-center gap-[7px] rounded-full px-[14px] text-[13.5px] font-medium transition-colors",
                  selected ? "bg-fg/[0.09] text-night-50" : "text-night-300 hover:bg-fg/[0.04] hover:text-night-50",
                  focusRing,
                )}
              >
                {p.label}
                <span className={clsx("text-[12px] tabular-nums", selected ? "text-night-300" : "text-night-400")}>
                  {counts[p.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="order-2 flex w-full gap-[8px] sm:ml-auto sm:w-auto">
          <Select
            aria-label="Category"
            value={category}
            onChange={(e) => setParam("category", e.target.value)}
            className="min-w-0 flex-1 sm:w-[170px] sm:flex-none"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Project"
            value={project}
            onChange={(e) => setParam("project", e.target.value)}
            className="hidden w-[170px] md:block"
          >
            <option value="">Any project</option>
            <option value="none">Not for a project</option>
            {projects.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="min-w-0 flex-1 sm:w-[160px] sm:flex-none"
          >
            {Object.entries(SORTS).map(([id, s]) => (
              <option key={id} value={id}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-[20px]">
        {isError ? (
          <div className="rounded-[20px] border border-dashed border-fg/[0.1]">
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
          <div className="space-y-[8px]">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[56px] rounded-[14px] bg-fg/[0.04] motion-safe:animate-pulse" />
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-fg/[0.1]">
            <EmptyState icon={ReceiptText} title="No expenses yet" action={logButton}>
              Log what you pay for to do your work, and see where the money goes.
            </EmptyState>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-fg/[0.1]">
            <EmptyState
              icon={Search}
              title="Nothing matches"
              action={
                filtered ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setParams({}, { replace: true });
                    }}
                  >
                    Show all expenses
                  </Button>
                ) : null
              }
            >
              {categoryName ? `No ${categoryName} expenses here. ` : ""}Try another search or time.
            </EmptyState>
          </div>
        ) : (
          <>
            <ExpenseTable expenses={visible} onOpen={(e) => setParam("expense", String(e.id))} />
            <p className="mt-[12px] px-[4px] text-[12.5px] tabular-nums text-night-400">
              {plural(visible.length, "expense")} · {formatMoney(sumOf(visible))}
              {categoryName && ` on ${categoryName}`}
            </p>
          </>
        )}
      </div>

      {logging && (
        <ExpenseModal
          open
          onClose={() => setParam("log", null)}
          defaults={{ category: categories.find((c) => String(c.id) === category) }}
        />
      )}
      {editing && <ExpenseModal open expense={editing} onClose={() => setParam("expense", null)} />}
    </Page>
  );
}
