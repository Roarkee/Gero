import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BellRing, PiggyBank, Plus, RotateCcw, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";

import { useBudgets } from "../hooks/useExpenses";
import { CategoryDot, budgetState, budgetTiming, periodName } from "../expenseLook";
import BudgetModal from "../components/BudgetModal";
import { BudgetCard, BudgetStanding } from "../components/parts";
import { Button, EmptyState, Page, PageHeader, focusRing, formatMoney } from "@/components/app";

function Section({ title, count, children }) {
  return (
    <section className="mt-[32px] first:mt-[28px]">
      <h2 className="flex items-baseline gap-[8px] text-[15px] font-semibold tracking-[-0.01em] text-night-50">
        {title}
        <span className="text-[13px] font-normal tabular-nums text-night-400">{count}</span>
      </h2>
      <div className="mt-[12px]">{children}</div>
    </section>
  );
}

export default function BudgetsPage() {
  const { data: budgets = [], isLoading, isError, refetch } = useBudgets();
  const [params, setParams] = useSearchParams();
  const [preset, setPreset] = useState(null);
  const creating = params.get("new") === "1" || !!preset;

  const groups = useMemo(() => {
    const by = { current: [], upcoming: [], ended: [] };
    budgets.forEach((b) => by[budgetTiming(b)].push(b));
    by.current.sort((a, b) => budgetState(b).used - budgetState(a).used);
    by.upcoming.sort((a, b) => a.start_date.localeCompare(b.start_date));
    by.ended.sort((a, b) => b.end_date.localeCompare(a.end_date));
    return by;
  }, [budgets]);

  // A category with a budget running now doesn't need "Set again".
  const running = new Set([...groups.current, ...groups.upcoming].map((b) => `${b.category}:${b.period}`));

  const open = () => setParams({ new: "1" }, { replace: true });
  const close = () => {
    setPreset(null);
    setParams({}, { replace: true });
  };

  const newButton = (
    <Button variant="primary" onClick={open}>
      <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
      New budget
    </Button>
  );

  return (
    <Page>
      <PageHeader
        title="Budgets"
        description="The most you want to spend on a category. You'll get a notification at 80%, and if you go over."
        actions={newButton}
      />

      {isError ? (
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState
            icon={TriangleAlert}
            title="Couldn't load your budgets"
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : isLoading ? (
        <div className="mt-[28px] grid gap-[12px] sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[150px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="mt-[28px] rounded-[24px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[36px]">
          <div className="flex max-w-[560px] items-start gap-[16px]">
            <span className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-full bg-fg/[0.05]">
              <PiggyBank className="h-[20px] w-[20px] text-night-300" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-night-50">Set your first budget</h2>
              <p className="mt-[6px] text-[14px] leading-[21px] text-night-300">
                Say how much you want to spend on something, like software or transport, each month. Gero keeps count as you log
                expenses.
              </p>
              <p className="mt-[12px] flex items-center gap-[8px] text-[13px] text-night-400">
                <BellRing className="h-[14px] w-[14px] shrink-0" aria-hidden="true" />
                You'll get a notification when you've used 80% of it, and if you go over.
              </p>
              <div className="mt-[20px]">{newButton}</div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <Section title="Running now" count={groups.current.length}>
            {groups.current.length ? (
              <div className="grid gap-[12px] sm:grid-cols-2 xl:grid-cols-3">
                {groups.current.map((b) => (
                  <BudgetCard key={b.id} budget={b} />
                ))}
              </div>
            ) : (
              <div className="rounded-[20px] border border-dashed border-fg/[0.1] px-[20px] py-[18px] text-[13.5px] text-night-400">
                No budget covers today. Set one again from below, or make a new one.
              </div>
            )}
          </Section>

          {groups.upcoming.length > 0 && (
            <Section title="Coming up" count={groups.upcoming.length}>
              <div className="grid gap-[12px] sm:grid-cols-2 xl:grid-cols-3">
                {groups.upcoming.map((b) => (
                  <BudgetCard key={b.id} budget={b} />
                ))}
              </div>
            </Section>
          )}

          {groups.ended.length > 0 && (
            <Section title="Ended" count={groups.ended.length}>
              <ul className="divide-y divide-fg/[0.05] overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
                {groups.ended.map((b) => {
                  const s = budgetState(b);
                  const again = !running.has(`${b.category}:${b.period}`) && b.period !== "custom";
                  return (
                    <li key={b.id} className="flex items-center gap-[12px] px-[16px] py-[12px] sm:px-[20px]">
                      <Link to={`/expenses/budgets/${b.id}`} className={clsx("group min-w-0 flex-1 rounded-[6px]", focusRing)}>
                        <span className="flex items-center gap-[8px]">
                          <CategoryDot color={b.category_color} />
                          <span className="truncate text-[14px] font-medium text-night-50 group-hover:underline">
                            {b.category_name}
                          </span>
                          <span className="shrink-0 text-[12.5px] text-night-400">{periodName(b)}</span>
                        </span>
                        <span className="ml-[16px] mt-[2px] block text-[12.5px] tabular-nums text-night-400">
                          {formatMoney(s.spent, 0)} of {formatMoney(s.limit, 0)} ·{" "}
                          <BudgetStanding budget={b} className={s.over ? "text-danger-soft" : undefined} />
                        </span>
                      </Link>
                      {again && (
                        <Button size="sm" variant="ghost" onClick={() => setPreset(b)}>
                          <RotateCcw className="h-[13px] w-[13px]" aria-hidden="true" />
                          Set again
                          <span className="sr-only"> for {b.category_name}</span>
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
        </>
      )}

      {creating && <BudgetModal open preset={preset} onClose={close} />}
    </Page>
  );
}
