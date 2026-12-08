import { clsx } from "clsx";

import { DETAIL_LABEL, PROVIDER_LABEL, longDay } from "../invoiceLook";
import { formatMoney, toNumber } from "@/components/app";

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Totals the way the server works them out: each line rounded, then tax on the subtotal.
export function totalsOf(items = [], taxRate = 0, paid = 0) {
  const subtotal = round2(items.reduce((sum, item) => sum + round2(toNumber(item.quantity) * toNumber(item.rate)), 0));
  const tax = round2((subtotal * toNumber(taxRate)) / 100);
  const total = round2(subtotal + tax);
  return { subtotal, tax, total, paid: toNumber(paid), balance: Math.max(0, round2(total - toNumber(paid))) };
}

const qtyText = (q) => {
  const n = toNumber(q);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, "");
};

// The invoice as the client sees it, on paper. Used as the live preview while
// drafting and as the record once it's sent.
//
// `doc`: { number, title, issueDate, dueDate, from: {name, email},
//          client: {name, company, email}, items: [{description, quantity, rate}],
//          taxRate, note, providers: [{id, provider_type, display_name, details}], paid }
export default function InvoiceDocument({ doc, compact = false, className }) {
  const items = (doc.items || []).filter((item) => item.description?.trim() || toNumber(item.rate) || toNumber(item.quantity) !== 1);
  const t = totalsOf(doc.items, doc.taxRate, doc.paid);
  const settled = t.total > 0 && t.balance === 0;

  return (
    <article
      aria-label="Invoice preview"
      className={clsx(
        "rounded-[14px] bg-[#fcfcfc] p-[20px] font-brand text-[#18181b] shadow-[0_30px_70px_-30px_rgba(0,0,0,0.9)]",
        compact ? "sm:p-[28px]" : "sm:p-[36px]",
        className,
      )}
    >
      {/* From and number */}
      <header className="flex flex-col-reverse gap-[16px] sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold tracking-[-0.02em]">{doc.from?.name || "Your name"}</p>
          {doc.from?.email && <p className="mt-[2px] truncate text-[12.5px] text-[#52525b]">{doc.from.email}</p>}
        </div>
        <div className="sm:text-right">
          <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] sm:text-[28px]">Invoice</p>
          <p className="mt-[6px] font-brand-mono text-[12.5px] text-[#52525b]">{doc.number || "Number on save"}</p>
        </div>
      </header>

      {/* Who and when */}
      <div className="mt-[28px] grid grid-cols-2 gap-x-[20px] gap-y-[16px] border-t border-[#e4e4e7] pt-[20px] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#71717a]">Bill to</p>
          {doc.client?.name ? (
            <>
              <p className="mt-[6px] truncate text-[14px] font-semibold">{doc.client.name}</p>
              {doc.client.company && doc.client.company !== doc.client.name && (
                <p className="truncate text-[12.5px] text-[#52525b]">{doc.client.company}</p>
              )}
              {doc.client.email && <p className="truncate text-[12.5px] text-[#52525b]">{doc.client.email}</p>}
            </>
          ) : (
            <p className="mt-[6px] text-[13px] text-[#a1a1aa]">Choose a client</p>
          )}
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#71717a]">Invoice date</p>
          <p className="mt-[6px] text-[13px]">{longDay(doc.issueDate) || "—"}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#71717a]">Due</p>
          <p className="mt-[6px] text-[13px] font-semibold">{longDay(doc.dueDate) || "—"}</p>
        </div>
      </div>

      {doc.title && <p className="mt-[26px] text-[15px] font-semibold tracking-[-0.01em]">{doc.title}</p>}

      {/* Lines */}
      <table className={clsx("w-full text-left text-[13px]", doc.title ? "mt-[12px]" : "mt-[26px]")}>
        <thead>
          <tr className="border-b border-[#18181b] text-[11px] uppercase tracking-[0.06em] text-[#52525b]">
            <th scope="col" className="py-[8px] pr-[12px] font-medium">Description</th>
            <th scope="col" className={clsx("w-[64px] py-[8px] pr-[12px] text-right font-medium", compact ? "hidden" : "hidden sm:table-cell")}>Qty</th>
            <th scope="col" className={clsx("w-[104px] py-[8px] pr-[12px] text-right font-medium", compact ? "hidden" : "hidden sm:table-cell")}>Rate</th>
            <th scope="col" className="w-[110px] py-[8px] text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr className="border-b border-[#e4e4e7]">
              <td colSpan={4} className="py-[18px] text-center text-[13px] text-[#a1a1aa]">
                Lines you add show here
              </td>
            </tr>
          ) : (
            items.map((item, i) => (
              <tr key={item.id ?? `new-${i}`} className="border-b border-[#e4e4e7] align-top">
                <td className="py-[10px] pr-[12px]">
                  <span className={clsx("block break-words", !item.description?.trim() && "text-[#a1a1aa]")}>
                    {item.description?.trim() || "Untitled line"}
                  </span>
                  <span className={clsx("mt-[2px] block text-[12px] tabular-nums text-[#71717a]", !compact && "sm:hidden")}>
                    {qtyText(item.quantity)} × {formatMoney(item.rate)}
                  </span>
                </td>
                <td className={clsx("py-[10px] pr-[12px] text-right tabular-nums", compact ? "hidden" : "hidden sm:table-cell")}>{qtyText(item.quantity)}</td>
                <td className={clsx("py-[10px] pr-[12px] text-right tabular-nums", compact ? "hidden" : "hidden sm:table-cell")}>{formatMoney(item.rate)}</td>
                <td className="py-[10px] text-right tabular-nums">{formatMoney(round2(toNumber(item.quantity) * toNumber(item.rate)))}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Totals */}
      <dl className="ml-auto mt-[14px] w-full max-w-[280px] space-y-[6px] text-[13px]">
        {t.tax > 0 && (
          <>
            <div className="flex justify-between gap-[12px]">
              <dt className="text-[#52525b]">Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(t.subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-[12px]">
              <dt className="text-[#52525b]">Tax ({toNumber(doc.taxRate)}%)</dt>
              <dd className="tabular-nums">{formatMoney(t.tax)}</dd>
            </div>
          </>
        )}
        <div className="flex justify-between gap-[12px] font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{formatMoney(t.total)}</dd>
        </div>
        {t.paid > 0 && (
          <div className="flex justify-between gap-[12px]">
            <dt className="text-[#52525b]">Paid</dt>
            <dd className="tabular-nums">−{formatMoney(t.paid)}</dd>
          </div>
        )}
        <div className="!mt-[10px] flex items-baseline justify-between gap-[12px] rounded-[8px] bg-[#f4f4f5] px-[12px] py-[10px]">
          <dt className="text-[13px] font-medium">{settled ? "Paid in full" : "Amount due"}</dt>
          <dd className="text-[17px] font-semibold tabular-nums tracking-[-0.02em]">{formatMoney(t.balance)}</dd>
        </div>
      </dl>

      {doc.note?.trim() && (
        <div className="mt-[26px]">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#71717a]">Note</p>
          <p className="mt-[6px] whitespace-pre-line break-words text-[13px] leading-[20px] text-[#3f3f46]">{doc.note.trim()}</p>
        </div>
      )}

      {!settled && doc.providers?.length > 0 && (
        <div className="mt-[22px] rounded-[10px] border border-[#e4e4e7] p-[14px]">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#71717a]">How to pay</p>
          <ul className="mt-[8px] grid gap-[12px] sm:grid-cols-2">
            {doc.providers.map((p) => {
              const details = Object.entries(p.details || {});
              return (
                <li key={p.id} className="min-w-0 text-[12.5px] leading-[18px]">
                  <p className="font-semibold">{p.display_name || PROVIDER_LABEL[p.provider_type] || "Payment"}</p>
                  {details.length ? (
                    details.map(([key, value]) => (
                      <p key={key} className="truncate text-[#52525b]">
                        {DETAIL_LABEL[key] || key}: <span className="text-[#18181b]">{value}</span>
                      </p>
                    ))
                  ) : (
                    <p className="text-[#52525b]">Pay online from the invoice link</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}
