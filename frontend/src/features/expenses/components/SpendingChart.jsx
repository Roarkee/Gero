import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { format, startOfMonth, subMonths } from "date-fns";

import { SPENT_COLOR, toDay } from "../expenseLook";
import { compactNumber, formatMoney, plural, toNumber } from "@/components/app";

const AXIS_TICK = { fill: "rgb(var(--night-400))", fontSize: 12, fontFamily: "Geist, Inter, sans-serif" };

// Expenses added up by month, oldest first, the current month last.
export function spendingByMonth(expenses = [], count = 6) {
  const now = new Date();
  const months = Array.from({ length: count }, (_, i) => {
    const start = startOfMonth(subMonths(now, count - 1 - i));
    return { key: format(start, "yyyy-MM"), label: format(start, "MMM"), full: format(start, "MMMM yyyy"), amount: 0, count: 0 };
  });
  const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
  expenses.forEach((e) => {
    const d = toDay(e.date);
    const month = d && byKey[format(d, "yyyy-MM")];
    if (month) {
      month.amount += toNumber(e.amount);
      month.count += 1;
    }
  });
  return months;
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="theme-dark min-w-[150px] rounded-[12px] border border-fg/10 bg-night-950/95 px-[12px] py-[10px] font-brand shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur">
      <p className="text-[12px] text-night-400">{row.full}</p>
      <p className="mt-[4px] text-[14px] font-semibold tabular-nums text-night-50">{formatMoney(row.amount)}</p>
      <p className="text-[12px] text-night-400">{row.count ? plural(row.count, "expense") : "Nothing logged"}</p>
    </div>
  );
}

export default function SpendingChart({ expenses, count = 6, height = 240 }) {
  const data = useMemo(() => spendingByMonth(expenses, count), [expenses, count]);
  const hasData = data.some((m) => m.amount > 0);

  return (
    <>
      <div className="relative min-w-0" style={{ height }}>
        <div className="absolute inset-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barCategoryGap="28%" margin={{ top: 4, right: 0, bottom: 0, left: -8 }}>
              <CartesianGrid vertical={false} stroke="rgb(var(--fg) / 0.06)" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={AXIS_TICK} dy={8} interval={0} />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={AXIS_TICK}
                tickFormatter={compactNumber}
                width={44}
                allowDecimals={false}
                domain={hasData ? [0, "auto"] : [0, 1000]}
              />
              {hasData && <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgb(var(--fg) / 0.04)", radius: 8 }} />}
              <Bar
                dataKey="amount"
                name="Spent"
                fill={SPENT_COLOR}
                maxBarSize={28}
                radius={[4, 4, 0, 0]}
                animationDuration={700}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {!hasData && (
          <div className="absolute inset-x-0 top-[34%] flex justify-center px-[16px]">
            <p className="flex items-center gap-[8px] rounded-full border border-fg/[0.08] bg-night-800/90 px-[14px] py-[8px] text-center text-[13px] text-night-300 backdrop-blur">
              <BarChart3 className="h-[15px] w-[15px] shrink-0 text-night-400" aria-hidden="true" />
              What you log shows up here
            </p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Spent each month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Spent</th>
            <th scope="col">Expenses</th>
          </tr>
        </thead>
        <tbody>
          {data.map((m) => (
            <tr key={m.key}>
              <th scope="row">{m.full}</th>
              <td>{formatMoney(m.amount)}</td>
              <td>{m.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
