import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { Panel, PanelLink, compactNumber, formatMoney, toNumber } from "./ui";

// Two series on the dark card, checked for colour-blind separation and 3:1
// contrast against night-800: accent blue for money in, orange for money out.
const SERIES = [
  { key: "revenue", label: "Earned", color: "rgb(var(--accent))" },
  { key: "expenses", label: "Spent", color: "#e76624" },
];

const AXIS_TICK = { fill: "rgb(var(--night-400))", fontSize: 12, fontFamily: "Geist, Inter, sans-serif" };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="theme-dark min-w-[170px] rounded-[12px] border border-fg/10 bg-night-950/95 px-[12px] py-[10px] font-brand shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur">
      <p className="text-[12px] text-night-400">
        {label} {row.year}
      </p>
      <ul className="mt-[6px] space-y-[4px]">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-[8px] text-[13px]">
            <span aria-hidden="true" className="h-[2px] w-[12px] rounded-full" style={{ background: series.color }} />
            <span className="font-semibold tabular-nums text-night-50">{formatMoney(row[series.key])}</span>
            <span className="text-night-400">{series.label.toLowerCase()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Money earned against money spent, month by month.
export default function CashflowChart({ months = [], className }) {
  const data = months.map((month) => ({
    ...month,
    revenue: toNumber(month.revenue),
    expenses: toNumber(month.expenses),
  }));
  const totals = data.reduce(
    (sum, month) => ({ revenue: sum.revenue + month.revenue, expenses: sum.expenses + month.expenses }),
    { revenue: 0, expenses: 0 },
  );
  const hasData = data.some((month) => month.revenue > 0 || month.expenses > 0);

  return (
    <Panel
      title="Earned and spent"
      description={`Last ${data.length || 6} months`}
      action={<PanelLink to="/invoices/insights">Insights</PanelLink>}
      className={className}
    >
      <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px]">
        {SERIES.map((series) => (
          <div key={series.key} className="flex items-center gap-[8px] text-[13px]">
            <span aria-hidden="true" className="h-[10px] w-[10px] rounded-[3px]" style={{ background: series.color }} />
            <span className="text-night-300">{series.label}</span>
            <span className="font-medium tabular-nums text-night-50">{formatMoney(totals[series.key], 0)}</span>
          </div>
        ))}
      </div>

      {/* The chart fills an absolutely placed box, so it always has a real size to measure. */}
      <div className="relative mt-[18px] h-[260px] min-w-0 xl:h-auto xl:min-h-[260px] xl:flex-1">
        <div className="absolute inset-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={2} barCategoryGap="30%" margin={{ top: 4, right: 0, bottom: 0, left: -8 }}>
              <CartesianGrid vertical={false} stroke="rgb(var(--fg) / 0.06)" />
              <XAxis dataKey="month_name" axisLine={false} tickLine={false} tick={AXIS_TICK} dy={8} />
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
              {SERIES.map((series) => (
                <Bar
                  key={series.key}
                  dataKey={series.key}
                  name={series.label}
                  fill={series.color}
                  maxBarSize={18}
                  radius={[4, 4, 0, 0]}
                  animationDuration={700}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        {!hasData && (
          <div className="absolute inset-x-0 top-[34%] flex justify-center px-[16px]">
            <p className="flex items-center gap-[8px] rounded-full border border-fg/[0.08] bg-night-800/90 px-[14px] py-[8px] text-center text-[13px] text-night-300 backdrop-blur">
              <BarChart3 className="h-[15px] w-[15px] shrink-0 text-night-400" aria-hidden="true" />
              No payments or expenses in the last 6 months yet
            </p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Money earned and spent each month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Earned</th>
            <th scope="col">Spent</th>
          </tr>
        </thead>
        <tbody>
          {data.map((month) => (
            <tr key={`${month.year}-${month.month}`}>
              <th scope="row">
                {month.month_name} {month.year}
              </th>
              <td>{formatMoney(month.revenue)}</td>
              <td>{formatMoney(month.expenses)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
