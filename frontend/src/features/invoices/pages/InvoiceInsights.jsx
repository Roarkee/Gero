import { useMemo } from "react";
import { Link } from "react-router-dom";
import { differenceInCalendarDays, subMonths } from "date-fns";
import { ChartColumn, Hourglass, PieChart, TriangleAlert, Users } from "lucide-react";
import { clsx } from "clsx";

import { useInvoices, usePayments } from "../hooks/useInvoices";
import { balanceOf, daysToDue, isOpen, toDay } from "../invoiceLook";
import MoneyInChart from "../components/MoneyInChart";
import { Button, EmptyState, Page, PageHeader, Panel, STATUS, Stat, focusRing, formatMoney, plural, toNumber } from "@/components/app";

const ACCENT = "rgb(var(--accent))";

// A labelled horizontal bar; the number beside it carries the value.
function BarRow({ label, sub, value, max, color = ACCENT, right, to }) {
  const pct = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  const name = to ? (
    <Link to={to} className={clsx("truncate rounded-[4px] text-night-50 hover:underline", focusRing)}>
      {label}
    </Link>
  ) : (
    <span className="truncate text-night-50">{label}</span>
  );
  return (
    <li>
      <div className="flex items-baseline justify-between gap-[12px] text-[13.5px]">
        <span className="flex min-w-0 items-baseline gap-[8px]">
          {name}
          {sub && <span className="shrink-0 text-[12px] text-night-400">{sub}</span>}
        </span>
        <span className="shrink-0 tabular-nums text-night-300">{right}</span>
      </div>
      <div className="mt-[7px] h-[6px] overflow-hidden rounded-full bg-fg/[0.06]">
        {value > 0 && <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />}
      </div>
    </li>
  );
}

const BUCKETS = [
  { id: "notdue", label: "Not due yet", test: (late) => late <= 0, color: ACCENT },
  { id: "b30", label: "1–30 days late", test: (late) => late >= 1 && late <= 30, color: STATUS.warning },
  { id: "b60", label: "31–60 days late", test: (late) => late >= 31 && late <= 60, color: STATUS.warning },
  { id: "b90", label: "61–90 days late", test: (late) => late >= 61 && late <= 90, color: STATUS.danger },
  { id: "b90p", label: "Over 90 days late", test: (late) => late > 90, color: STATUS.danger },
];

const median = (values) => {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};

export default function InvoiceInsights() {
  const { data: invoices = [], isLoading, isError, refetch } = useInvoices();
  const { data: payments = [], isLoading: loadingPayments } = usePayments();

  const view = useMemo(() => {
    const byId = Object.fromEntries(invoices.map((i) => [i.id, i]));
    const since = subMonths(new Date(), 12);
    const recent = payments.filter((p) => toDay(p.payment_date) >= since);
    const received = recent.reduce((s, p) => s + toNumber(p.amount), 0);

    // Owed, by how late it is.
    const open = invoices.filter(isOpen);
    const buckets = BUCKETS.map((b) => {
      const rows = open.filter((i) => b.test(-(daysToDue(i) ?? 0)));
      return { ...b, amount: rows.reduce((s, i) => s + balanceOf(i), 0), count: rows.length };
    });

    // How long each paid invoice took, from the invoice date to the last payment.
    const paid = invoices.filter((i) => i.status === "paid" && i.paid_date && i.issue_date);
    const took = paid.map((i) => ({
      invoice: i,
      days: Math.max(0, differenceInCalendarDays(toDay(i.paid_date), toDay(i.issue_date))),
      onTime: toDay(i.paid_date) <= toDay(i.due_date),
    }));
    const clientSpeed = {};
    took.forEach(({ invoice, days, onTime }) => {
      const key = invoice.client || `name:${invoice.client_name}`;
      const row = (clientSpeed[key] ||= { id: invoice.client, name: invoice.client_name || "No client", days: [], onTime: 0 });
      row.days.push(days);
      if (onTime) row.onTime += 1;
    });
    const speed = Object.values(clientSpeed)
      .map((c) => ({ ...c, avg: Math.round(c.days.reduce((s, d) => s + d, 0) / c.days.length) }))
      .sort((a, b) => b.avg - a.avg);

    // Who the money came from, last 12 months.
    const share = {};
    recent.forEach((p) => {
      const inv = byId[p.invoice];
      const key = inv?.client || `name:${inv?.client_name || "Other"}`;
      const row = (share[key] ||= { id: inv?.client, name: inv?.client_name || "No client", amount: 0 });
      row.amount += toNumber(p.amount);
    });
    const sources = Object.values(share).sort((a, b) => b.amount - a.amount);
    // Six clients or fewer are all shown; past that, the smallest fold into one row.
    const top = sources.length <= 6 ? sources : sources.slice(0, 5);
    if (sources.length > 6) {
      top.push({ id: null, name: `${sources.length - 5} other clients`, amount: sources.slice(5).reduce((s, c) => s + c.amount, 0), other: true });
    }

    return {
      received,
      perMonth: received / 12,
      buckets,
      owed: open.reduce((s, i) => s + balanceOf(i), 0),
      typical: median(took.map((t) => t.days)),
      onTimeRate: took.length ? Math.round((took.filter((t) => t.onTime).length / took.length) * 100) : null,
      paidCount: took.length,
      speed,
      sources: top,
      topShare: received > 0 && sources[0] ? sources[0].amount / received : 0,
      topName: sources[0]?.name,
    };
  }, [invoices, payments]);

  if (isError) {
    return (
      <Page>
        <EmptyState
          icon={TriangleAlert}
          title="Couldn't load your invoices"
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      </Page>
    );
  }

  const loading = isLoading || loadingPayments;
  const maxBucket = Math.max(0, ...view.buckets.map((b) => b.amount));
  const maxSpeed = Math.max(0, ...view.speed.map((c) => c.avg));
  const maxSource = Math.max(0, ...view.sources.map((c) => c.amount));

  return (
    <Page>
      <PageHeader title="Insights" description="How much comes in, how fast clients pay, and who it comes from." />

      {loading ? (
        <div className="mt-[28px] grid grid-cols-2 gap-[12px] xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[124px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-[28px] grid grid-cols-2 gap-[12px] xl:grid-cols-4">
            <Stat
              label="Received, last 12 months"
              value={formatMoney(view.received, 0)}
              valueClassName="text-[22px] sm:text-[28px]"
              note={view.received ? `About ${formatMoney(view.perMonth, 0)} a month` : "No payments yet"}
            />
            <Stat
              label="Owed to you"
              value={formatMoney(view.owed, 0)}
              valueClassName="text-[22px] sm:text-[28px]"
              note={view.buckets[0].amount < view.owed ? `${formatMoney(view.owed - view.buckets[0].amount, 0)} of it late` : "None of it late"}
            />
            <Stat
              label="Typical time to get paid"
              value={view.typical ?? "—"}
              unit={view.typical != null ? (view.typical === 1 ? "day" : "days") : null}
              note={view.paidCount ? `From the invoice date, across ${plural(view.paidCount, "paid invoice")}` : "Shows once invoices are paid"}
            />
            <Stat
              label="Paid on time"
              value={view.onTimeRate ?? "—"}
              unit={view.onTimeRate != null ? "%" : null}
              note={view.onTimeRate != null ? "Paid on or before the due date" : "Shows once invoices are paid"}
            />
          </div>

          <Panel title="Money in" description="Payments received each month, last 12 months." className="mt-[16px]">
            <MoneyInChart payments={payments} count={12} height={260} />
          </Panel>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-2">
            <Panel title="Owed, by how late" description="What's still unpaid on sent invoices.">
              {view.owed === 0 ? (
                <EmptyState icon={Hourglass} title="Nobody owes you right now" className="py-[24px]" />
              ) : (
                <ul className="space-y-[16px]">
                  {view.buckets.map((b) => (
                    <BarRow
                      key={b.id}
                      label={b.label}
                      sub={b.count ? plural(b.count, "invoice") : null}
                      value={b.amount}
                      max={maxBucket}
                      color={b.color}
                      right={formatMoney(b.amount, 0)}
                    />
                  ))}
                </ul>
              )}
              {view.buckets.slice(1).some((b) => b.amount > 0) && (
                <Link
                  to="/invoices/list?show=overdue"
                  className={clsx("mt-[18px] self-start rounded-[6px] text-[13px] font-medium text-night-300 hover:text-night-50", focusRing)}
                >
                  See overdue invoices →
                </Link>
              )}
            </Panel>

            <Panel title="How fast clients pay" description="Average days from the invoice date to paid in full.">
              {view.speed.length === 0 ? (
                <EmptyState icon={Users} title="No paid invoices yet" className="py-[24px]">
                  Once clients pay, you'll see who pays quickly and who needs a nudge.
                </EmptyState>
              ) : (
                <ul className="space-y-[16px]">
                  {view.speed.slice(0, 6).map((c) => (
                    <BarRow
                      key={c.id || c.name}
                      label={c.name}
                      to={c.id ? `/clients/${c.id}` : undefined}
                      sub={`${c.onTime} of ${c.days.length} on time`}
                      value={c.avg}
                      max={maxSpeed}
                      right={`${c.avg} ${c.avg === 1 ? "day" : "days"}`}
                    />
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel title="Where your money comes from" description="Share of payments by client, last 12 months." className="mt-[16px]">
            {view.sources.length === 0 ? (
              <EmptyState icon={PieChart} title="No payments in the last 12 months" className="py-[24px]" />
            ) : (
              <div className="grid gap-[24px] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <ul className="space-y-[16px]">
                  {view.sources.map((c) => (
                    <BarRow
                      key={c.id || c.name}
                      label={c.name}
                      to={c.id ? `/clients/${c.id}` : undefined}
                      value={c.amount}
                      max={maxSource}
                      color={c.other ? "rgb(var(--night-400))" : ACCENT}
                      right={`${formatMoney(c.amount, 0)} · ${Math.round((c.amount / view.received) * 100)}%`}
                    />
                  ))}
                </ul>
                <div
                  className={clsx(
                    "self-start rounded-[16px] border p-[16px] text-[13.5px] leading-[20px]",
                    view.topShare > 0.4 ? "border-warning/25 bg-warning/[0.06]" : "border-fg/[0.06] bg-night-900/50",
                  )}
                >
                  {view.topShare > 0.4 ? (
                    <>
                      <p className="flex items-center gap-[8px] font-medium text-warning-soft">
                        <TriangleAlert className="h-[15px] w-[15px]" aria-hidden="true" />
                        {Math.round(view.topShare * 100)}% from one client
                      </p>
                      <p className="mt-[6px] text-night-300">
                        Most of your income comes from {view.topName}. If they slow down or stop, it hits hard. Worth lining up
                        another regular client.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="flex items-center gap-[8px] font-medium text-night-50">
                        <ChartColumn className="h-[15px] w-[15px] text-night-400" aria-hidden="true" />
                        Nicely spread out
                      </p>
                      <p className="mt-[6px] text-night-300">
                        No single client brings in more than 40% of your income, so losing one wouldn't sink the month.
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}
          </Panel>
        </>
      )}
    </Page>
  );
}
