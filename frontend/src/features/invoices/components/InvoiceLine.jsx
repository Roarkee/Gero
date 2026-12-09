import { Link } from "react-router-dom";
import { clsx } from "clsx";

import { balanceOf, invoiceName, isLate, whenText } from "../invoiceLook";
import { focusRing, formatMoney, toNumber } from "@/components/app";

// One invoice in a short list: who, what, how much and when. `action` sits
// at the end (a button), outside the link.
export default function InvoiceLine({ invoice, action, amount = "balance" }) {
  const late = isLate(invoice);
  const value = amount === "total" ? toNumber(invoice.total_amount) : balanceOf(invoice);
  return (
    <li className="flex items-center gap-[10px] px-[8px] py-[4px]">
      <Link
        to={`/invoices/${invoice.id}`}
        className={clsx(
          "-mx-[8px] flex min-w-0 flex-1 items-center gap-[12px] rounded-[12px] px-[8px] py-[8px] transition-colors hover:bg-fg/[0.03]",
          focusRing,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-night-50">{invoice.client_name || "No client"}</span>
          <span className="mt-[1px] block truncate text-[12.5px] text-night-400">
            <span className="font-brand-mono">{invoice.invoice_number}</span> · {invoiceName(invoice)}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[14px] tabular-nums text-night-50">{formatMoney(value, 0)}</span>
          <span className={clsx("block text-[12px]", late ? "text-warning-soft" : "text-night-400")}>{whenText(invoice)}</span>
        </span>
      </Link>
      {action}
    </li>
  );
}
