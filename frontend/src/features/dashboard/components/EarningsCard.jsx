import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { clsx } from "clsx";
import { format } from "date-fns";
import { stageGrid, stagePanel } from "@/components/brand";
import { compactNumber, formatMoney, toNumber } from "./ui";

// Money earned in each of the last six months, this month (so far) in white.
function RevenueTrend({ months }) {
  const data = months.map((month) => ({
    key: `${month.year}-${month.month}`,
    label: month.month_name,
    year: month.year,
    value: toNumber(month.revenue),
  }));
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.value), 1);
  const summary = data.map((d) => `${d.label} ${formatMoney(d.value, 0)}`).join(", ");

  return (
    <figure className="w-full shrink-0 md:w-[210px]">
      <figcaption className="mb-[10px] text-[12px] text-fg/70">Last 6 months</figcaption>
      <div role="img" aria-label={`Earned per month: ${summary}`} className="flex h-[92px] items-end gap-[8px]">
        {data.map((d, index) => {
          const current = index === data.length - 1;
          return (
            <div key={d.key} className="group flex h-full flex-1 items-end justify-center">
              <div
                title={`${d.label} ${d.year}: ${formatMoney(d.value)}`}
                className={clsx(
                  "relative w-full max-w-[22px] rounded-t-[4px] transition-colors",
                  current ? "bg-white" : "bg-fg/30 group-hover:bg-fg/55",
                )}
                style={{ height: `${Math.max((d.value / max) * 100, 3)}%` }}
              >
                <span className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-night-950/80 px-[6px] py-[2px] text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                  {compactNumber(d.value)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-[8px] flex gap-[8px]">
        {data.map((d, index) => (
          <span
            key={d.key}
            className={clsx(
              "flex-1 text-center font-brand-mono text-[10.5px] uppercase tracking-[0.04em]",
              index === data.length - 1 ? "text-white" : "text-fg/60",
            )}
          >
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

// The money paid to the freelancer this month: the one big number on the page.
export default function EarningsCard({ kpis, months = [], className }) {
  const month = format(new Date(), "MMMM");
  const earned = toNumber(kpis.monthly_revenue);
  const spent = toNumber(kpis.monthly_expenses);
  const profit = toNumber(kpis.profit_this_month);
  const margin = earned > 0 ? Math.round((profit / earned) * 100) : null;

  const [whole, cents] = earned
    .toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .split(".");

  const figures = [
    { label: "Spent", value: formatMoney(spent) },
    { label: "Profit", value: formatMoney(profit) },
    { label: "You kept", value: margin === null ? "—" : `${margin}%` },
  ];

  return (
    <section
      aria-labelledby="earned-title"
      className={clsx(
        // The blue card is the same in both themes.
        "theme-dark relative isolate flex min-h-[320px] flex-col overflow-hidden rounded-[24px] p-[24px] text-white shadow-[0_30px_60px_-30px_rgba(20,43,136,0.9)] sm:p-[32px]",
        stagePanel,
        className,
      )}
    >
      <div aria-hidden="true" className={clsx("absolute inset-0 -z-10", stageGrid)} />

      <div className="flex items-start justify-between gap-[16px]">
        <h2 id="earned-title" className="text-[15px] font-medium text-fg/85">
          Earned in {month}
        </h2>
        <Link
          to="/invoices/insights"
          className="inline-flex h-[32px] shrink-0 items-center gap-[6px] rounded-full border border-fg/25 bg-fg/10 px-[12px] text-[13px] font-medium text-white backdrop-blur-md transition-colors hover:border-fg/50 hover:bg-fg/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Insights
          <ArrowUpRight className="h-[14px] w-[14px]" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-[18px] flex flex-col gap-[24px] pb-[28px] md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="flex items-start gap-[8px] leading-none">
            <span className="mt-[7px] text-[20px] font-medium text-fg/75 sm:mt-[9px] sm:text-[24px]">GH₵</span>
            <span className="text-[52px] font-semibold tracking-[-0.045em] sm:text-[64px]">
              {whole}
              <span className="text-fg/50">.{cents}</span>
            </span>
          </p>
          <p className="mt-[12px] text-[14px] text-fg/75">Paid to you by clients since 1 {month}.</p>
        </div>
        <RevenueTrend months={months} />
      </div>

      <dl className="mt-auto grid grid-cols-1 divide-y divide-fg/15 rounded-[16px] bg-[#0b1550]/35 ring-1 ring-inset ring-fg/15 backdrop-blur-md sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-[16px]">
        {figures.map((figure) => (
          <div key={figure.label} className="flex min-w-0 items-baseline justify-between gap-[12px] px-[16px] py-[11px] sm:block sm:px-[20px] sm:py-0">
            <dt className="text-[13px] text-fg/70 sm:text-[12.5px]">{figure.label}</dt>
            <dd className="truncate text-[15px] font-semibold tracking-[-0.01em] sm:mt-[4px] sm:text-[18px]">{figure.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
