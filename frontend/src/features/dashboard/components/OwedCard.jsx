import { Link } from "react-router-dom";
import { CircleCheck, Clock } from "lucide-react";
import { clsx } from "clsx";
import { EmptyNote, Money, Panel, PanelLink, STATUS, focusRing, formatMoney, plural, toNumber } from "./ui";

// What clients still owe, how much of it is late, and the late invoices.
export default function OwedCard({ kpis, overdueInvoices = [], className }) {
  const owed = toNumber(kpis.outstanding_invoice_amount);
  const overdue = Math.min(toNumber(kpis.overdue_invoice_amount), owed);
  const notDue = Math.max(owed - overdue, 0);
  const overdueShare = owed > 0 ? (overdue / owed) * 100 : 0;

  return (
    <Panel title="Owed to you" action={<PanelLink to="/invoices">Invoices</PanelLink>} className={className}>
      <Money
        value={owed}
        className="block text-[38px] font-semibold leading-none tracking-[-0.035em] text-night-50"
        currencyClassName="text-[18px] font-medium tracking-normal text-night-300"
        centsClassName="text-night-400"
      />

      {owed > 0 && (
        <>
          <div
            role="img"
            aria-label={`${formatMoney(overdue)} overdue and ${formatMoney(notDue)} not due yet`}
            className="mt-[20px] flex h-[8px] gap-[2px]"
          >
            {overdue > 0 && (
              <span
                className="h-full rounded-full"
                style={{ width: `${overdueShare}%`, minWidth: 8, background: STATUS.warning }}
              />
            )}
            {notDue > 0 && <span className="h-full min-w-[8px] flex-1 rounded-full bg-accent" />}
          </div>
          <dl className="mt-[12px] flex flex-wrap gap-x-[22px] gap-y-[6px] text-[13px]">
            <div className="flex items-center gap-[8px]">
              <span aria-hidden="true" className="h-[8px] w-[8px] rounded-full" style={{ background: STATUS.warning }} />
              <dt className="text-night-300">Overdue</dt>
              <dd className="font-medium tabular-nums text-night-50">{formatMoney(overdue)}</dd>
            </div>
            <div className="flex items-center gap-[8px]">
              <span aria-hidden="true" className="h-[8px] w-[8px] rounded-full bg-accent" />
              <dt className="text-night-300">Not due yet</dt>
              <dd className="font-medium tabular-nums text-night-50">{formatMoney(notDue)}</dd>
            </div>
          </dl>
        </>
      )}

      <div className="mt-[22px] flex flex-1 flex-col border-t border-white/[0.06] pt-[16px]">
        <h3 className="font-brand-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-night-400">
          Overdue invoices
        </h3>
        {overdueInvoices.length === 0 ? (
          <EmptyNote icon={CircleCheck} title="Nothing is overdue">
            Every invoice you've sent is still within its due date.
          </EmptyNote>
        ) : (
          <ul role="list" className="mt-[8px] space-y-[2px]">
            {overdueInvoices.map((invoice) => (
              <li key={invoice.id}>
                <Link
                  to={`/invoices/${invoice.id}`}
                  className={clsx(
                    "-mx-[10px] flex items-center gap-[12px] rounded-[12px] px-[10px] py-[10px] transition-colors hover:bg-white/[0.04]",
                    focusRing,
                  )}
                >
                  <span className="grid h-[36px] w-[36px] shrink-0 place-items-center rounded-full bg-[#fbb315]/10">
                    <Clock className="h-[16px] w-[16px]" style={{ color: STATUS.warning }} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-night-50">{invoice.client_name}</span>
                    <span className="mt-[2px] block truncate font-brand-mono text-[12px] text-night-400">
                      {invoice.invoice_number}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[14px] font-medium tabular-nums text-night-50">
                      {formatMoney(invoice.amount_due)}
                    </span>
                    <span className="mt-[2px] block text-[12.5px] text-night-300">
                      {invoice.days_overdue > 0 ? `${plural(invoice.days_overdue, "day")} late` : "Due today"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
