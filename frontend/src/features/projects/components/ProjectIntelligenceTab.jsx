import { differenceInCalendarDays, format, formatDistanceToNowStrict } from "date-fns";
import { Check, Minus } from "lucide-react";
import { clsx } from "clsx";

import { useProjectIntelligence } from "../hooks/useProjectIntelligence";
import TabBody from "./TabBody";
import { Meter, Panel, Pill, STATUS, Stat, formatMinutes, formatMoney, toNumber } from "@/components/app";

const HEALTH = {
  excellent: { label: "Excellent", tone: "good" },
  good: { label: "Good", tone: "accent" },
  warning: { label: "Needs attention", tone: "warning" },
  critical: { label: "At risk", tone: "danger" },
};

const RISK = {
  low: { label: "Low", tone: "good" },
  medium: { label: "Medium", tone: "warning" },
  high: { label: "High", tone: "danger" },
};

const pct = (value) => `${Math.round(toNumber(value))}%`;

// One rule from the health score, and whether this project passes it.
function Rule({ ok, children, cost }) {
  return (
    <li className="flex items-start gap-[10px]">
      <span
        className={clsx(
          "mt-[1px] grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full",
          ok ? "bg-[#34d399]/15 text-[#34d399]" : "bg-[#fbb315]/15 text-[#fbb315]",
        )}
      >
        {ok ? <Check className="h-[11px] w-[11px]" strokeWidth={3} aria-hidden="true" /> : <Minus className="h-[11px] w-[11px]" strokeWidth={3} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1 text-[13.5px] leading-[20px] text-night-300">{children}</span>
      <span className={clsx("shrink-0 text-[13px] tabular-nums", ok ? "text-night-400" : "font-medium text-night-50")}>
        {ok ? "0" : `−${cost}`}
      </span>
      <span className="sr-only">{ok ? "No points lost" : `${cost} points lost`}</span>
    </li>
  );
}

function Ledger({ rows, total }) {
  return (
    <dl className="divide-y divide-white/[0.05]">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-[16px] py-[11px]">
          <dt className="min-w-0 text-[13.5px] text-night-300">
            {row.label}
            {row.note && <span className="mt-[2px] block text-[12.5px] text-night-400">{row.note}</span>}
          </dt>
          <dd className="shrink-0 text-[14px] tabular-nums text-night-50">{row.value}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-[16px] pt-[14px]">
        <dt className="text-[14px] font-medium text-night-50">{total.label}</dt>
        <dd className="text-right">
          <span className="text-[20px] font-semibold tabular-nums tracking-[-0.02em] text-night-50">{total.value}</span>
          {total.note && <span className="block text-[12.5px] text-night-400">{total.note}</span>}
        </dd>
      </div>
    </dl>
  );
}

export default function ProjectIntelligenceTab({ project }) {
  const { healthQuery } = useProjectIntelligence(project.id);
  const data = healthQuery.data || {};
  const money = data.profitability || {};
  const work = data.productivity || {};
  const delivery = data.delivery || {};

  if (healthQuery.isLoading) {
    return (
      <TabBody>
        <div className="grid gap-[16px] lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[220px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      </TabBody>
    );
  }

  const score = Math.round(toNumber(data.health_score));
  const health = HEALTH[data.health_label] || { label: data.health_label || "Unknown", tone: "neutral" };
  const risk = RISK[delivery.risk_level] || { label: delivery.risk_level || "Unknown", tone: "neutral" };

  const revenue = toNumber(money.revenue);
  const labour = toNumber(money.labor_cost);
  const expenses = toNumber(money.expenses);
  const profit = toNumber(money.profit);
  const margin = toNumber(money.profit_margin);
  const overduePct = toNumber(delivery.overdue_percentage);
  const completion = toNumber(work.completion_percentage);
  const totalTasks = toNumber(work.total_tasks);
  const minutes = toNumber(work.time_logged_minutes);
  const rate = toNumber(project.hourly_rate);
  const effective = toNumber(work.effective_hourly_rate);
  const velocity = toNumber(delivery.velocity);

  const finish = delivery.estimated_completion_date ? new Date(delivery.estimated_completion_date) : null;
  const due = project.due_date ? new Date(project.due_date) : null;
  const slack = finish && due ? differenceInCalendarDays(due, finish) : null;
  const lastActivity = delivery.last_activity ? new Date(delivery.last_activity) : null;

  return (
    <TabBody className="space-y-[16px]">
      <div className="grid gap-[16px] lg:grid-cols-2">
        <Panel title="Health" description="How the project scores, out of 100." action={<Pill tone={health.tone} dot>{health.label}</Pill>}>
          <div className="flex items-end gap-[10px]">
            <p className="text-[44px] font-semibold leading-none tracking-[-0.04em] text-night-50">{score}</p>
            <p className="pb-[6px] text-[14px] text-night-400">of 100</p>
          </div>
          <Meter value={score} tone={health.tone === "danger" ? "danger" : health.tone === "warning" ? "warning" : "good"} label="Health score" className="mt-[14px]" />
          <ul className="mt-[20px] space-y-[12px]">
            <Rule ok={overduePct === 0} cost={Math.round(overduePct * 0.5)}>
              {overduePct === 0
                ? "No open tasks are overdue."
                : `${pct(overduePct)} of tasks are overdue. Each percent costs half a point.`}
            </Rule>
            <Rule ok={!(revenue > 0 && margin < 20)} cost={20}>
              {revenue > 0
                ? `Profit margin is ${pct(margin)}. Under 20% costs 20 points.`
                : "No payments yet, so profit isn't scored."}
            </Rule>
            <Rule ok={!(totalTasks > 0 && completion < 50)} cost={15}>
              {totalTasks > 0
                ? `${pct(completion)} of tasks are done. Under half costs 15 points.`
                : "No tasks yet, so progress isn't scored."}
            </Rule>
          </ul>
        </Panel>

        <Panel title="Profit so far" description="From invoices marked paid on this project.">
          <Ledger
            rows={[
              { label: "Paid to you", value: formatMoney(revenue, 0) },
              {
                label: "Your time",
                note: rate > 0 ? `${formatMinutes(minutes)} at ${formatMoney(rate)} an hour` : "No hourly rate set",
                value: `− ${formatMoney(labour, 0)}`,
              },
              { label: "Expenses", value: `− ${formatMoney(expenses, 0)}` },
            ]}
            total={{
              label: profit < 0 ? "Loss" : "Profit",
              value: formatMoney(Math.abs(profit), 0),
              note: revenue > 0 ? `${pct(margin)} margin` : null,
            }}
          />
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-[12px] xl:grid-cols-4">
        <Stat
          label="Pace"
          value={velocity ? velocity.toLocaleString("en-GB", { maximumFractionDigits: 1 }) : "0"}
          unit="tasks a day"
          note={`${toNumber(delivery.remaining_tasks)} left to do`}
        />
        <Stat
          label="Done by, at this pace"
          value={finish ? format(finish, "d MMM") : "—"}
          note={
            slack === null ? (
              due ? "Not enough finished yet to tell" : "No due date to compare"
            ) : slack >= 0 ? (
              `${slack} ${slack === 1 ? "day" : "days"} before it's due`
            ) : (
              <span className="inline-flex items-center gap-[6px] text-night-50">
                <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full" style={{ background: STATUS.warning }} />
                {Math.abs(slack)} {Math.abs(slack) === 1 ? "day" : "days"} after it's due
              </span>
            )
          }
        />
        <Stat
          label="Earning per hour"
          value={effective ? formatMoney(effective, 0) : "—"}
          note={
            effective && rate
              ? `${Math.abs(Math.round(((effective - rate) / rate) * 100))}% ${effective >= rate ? "above" : "below"} your ${formatMoney(rate, 0)} rate`
              : "Paid so far, over time logged"
          }
        />
        <Stat
          label="Delivery risk"
          value={risk.label}
          valueClassName={clsx(risk.tone === "danger" && "text-[#fca5a5]", risk.tone === "warning" && "text-[#fcd34d]")}
          note={
            delivery.stalled
              ? "No activity for a week or more"
              : lastActivity
                ? `Last activity ${formatDistanceToNowStrict(lastActivity, { addSuffix: true })}`
                : "No activity yet"
          }
        />
      </div>
    </TabBody>
  );
}
