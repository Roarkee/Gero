import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FilePlus2, ReceiptText, Search, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";

import { useInvoices } from "../hooks/useInvoices";
import {
  InvoiceStatusPill,
  balanceOf,
  dayText,
  invoiceName,
  isLate,
  isOpen,
  toDay,
  whenText,
} from "../invoiceLook";
import NewInvoiceModal from "../components/NewInvoiceModal";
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

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "draft", label: "Drafts", test: (i) => i.status === "draft" },
  { id: "waiting", label: "Waiting", test: (i) => isOpen(i) && !isLate(i) },
  { id: "overdue", label: "Overdue", test: isLate },
  { id: "paid", label: "Paid", test: (i) => i.status === "paid" },
  { id: "cancelled", label: "Cancelled", test: (i) => i.status === "cancelled" },
];

const time = (v) => toDay(v)?.getTime() || 0;

const SORTS = {
  newest: { label: "Newest first", fn: (a, b) => time(b.issue_date) - time(a.issue_date) || b.id - a.id },
  due: { label: "Due soonest", fn: (a, b) => time(a.due_date) - time(b.due_date) },
  amount: { label: "Largest amount", fn: (a, b) => toNumber(b.total_amount) - toNumber(a.total_amount) },
  client: { label: "Client A–Z", fn: (a, b) => (a.client_name || "").localeCompare(b.client_name || "") },
};

function InvoiceTable({ invoices }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
      <table className="w-full table-fixed text-left">
        <thead>
          <tr className="border-b border-fg/[0.06] text-[12px] text-night-400">
            <th scope="col" className="px-[16px] py-[12px] font-medium sm:px-[20px]">Invoice</th>
            <th scope="col" className="hidden w-[128px] px-[12px] py-[12px] font-medium sm:table-cell">Status</th>
            <th scope="col" className="hidden w-[96px] px-[12px] py-[12px] font-medium lg:table-cell">Issued</th>
            <th scope="col" className="hidden w-[132px] px-[12px] py-[12px] font-medium md:table-cell">Due</th>
            <th scope="col" className="w-[112px] px-[16px] py-[12px] text-right font-medium sm:w-[150px] sm:px-[20px]">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-fg/[0.05]">
          {invoices.map((invoice) => {
            const late = isLate(invoice);
            const owed = balanceOf(invoice);
            const partly = invoice.status === "partly_paid";
            return (
              <tr key={invoice.id} className="group transition-colors hover:bg-fg/[0.025]">
                <td className="px-[16px] py-[12px] sm:px-[20px]">
                  <Link
                    to={`/invoices/${invoice.id}`}
                    className={clsx(
                      "block rounded-[6px]",
                      focusRing,
                    )}
                  >
                    <span className="flex items-baseline gap-[8px]">
                      <span className="truncate text-[14.5px] font-medium text-night-50 group-hover:underline">
                        {invoice.client_name || "No client"}
                      </span>
                    </span>
                    <span className="mt-[2px] block truncate text-[12.5px] text-night-400">
                      <span className="font-brand-mono">{invoice.invoice_number}</span> · {invoiceName(invoice)}
                    </span>
                  </Link>
                  {/* Phones hide the other columns, so status and timing ride here. */}
                  <span className="mt-[6px] flex items-center gap-[8px] sm:hidden">
                    <InvoiceStatusPill invoice={invoice} status={late && invoice.status === "sent" ? "overdue" : undefined} />
                    <span className={clsx("truncate text-[12px]", late ? "text-warning-soft" : "text-night-400")}>{whenText(invoice)}</span>
                  </span>
                </td>
                <td className="hidden px-[12px] py-[12px] sm:table-cell">
                  <InvoiceStatusPill invoice={invoice} status={late && invoice.status === "sent" ? "overdue" : undefined} />
                </td>
                <td className="hidden px-[12px] py-[12px] text-[13px] text-night-300 lg:table-cell">{dayText(invoice.issue_date)}</td>
                <td className="hidden px-[12px] py-[12px] text-[13px] md:table-cell">
                  <span className={late ? "text-warning-soft" : "text-night-300"}>
                    {isOpen(invoice) ? whenText(invoice) : invoice.status === "paid" ? whenText(invoice) : dayText(invoice.due_date)}
                  </span>
                </td>
                <td className="px-[16px] py-[12px] text-right align-top sm:px-[20px] sm:align-middle">
                  <span
                    className={clsx(
                      "block text-[14px] tabular-nums",
                      invoice.status === "cancelled" ? "text-night-400 line-through" : "text-night-50",
                    )}
                  >
                    {formatMoney(invoice.total_amount, 0)}
                  </span>
                  {partly && <span className="block text-[12px] tabular-nums text-night-400">{formatMoney(owed, 0)} owed</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function InvoicesList() {
  const { data: invoices = [], isLoading, isError, refetch } = useInvoices();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [client, setClient] = useState("");
  const [sort, setSort] = useState("newest");
  const [creating, setCreating] = useState(false);

  const filter = FILTERS.some((f) => f.id === params.get("show")) ? params.get("show") : "all";
  const setFilter = (id) => setParams(id === "all" ? {} : { show: id }, { replace: true });

  const clients = useMemo(() => {
    const seen = new Map();
    invoices.forEach((i) => i.client_name && seen.set(i.client ? String(i.client) : `name:${i.client_name}`, i.client_name));
    return [...seen.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [invoices]);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, invoices.filter(f.test).length])),
    [invoices],
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const test = FILTERS.find((f) => f.id === filter).test;
    return invoices
      .filter((i) => {
        if (!test(i)) return false;
        if (client && (i.client ? String(i.client) : `name:${i.client_name}`) !== client) return false;
        if (!q) return true;
        return [i.invoice_number, i.client_name, i.title, i.project_name].some((v) => (v || "").toLowerCase().includes(q));
      })
      .sort(SORTS[sort].fn);
  }, [invoices, search, filter, client, sort]);

  const shownTotal = visible.reduce((s, i) => s + (i.status === "cancelled" ? 0 : toNumber(i.total_amount)), 0);
  const shownOwed = visible.filter(isOpen).reduce((s, i) => s + balanceOf(i), 0);

  const newInvoice = (
    <Button variant="primary" onClick={() => setCreating(true)}>
      <FilePlus2 className="h-[16px] w-[16px]" aria-hidden="true" />
      New invoice
    </Button>
  );

  return (
    <Page>
      <PageHeader
        title="All invoices"
        description={isLoading ? "Loading your invoices…" : `${plural(invoices.length, "invoice")}, drafts included.`}
        actions={newInvoice}
      />

      <div className="mt-[28px] flex flex-wrap items-center gap-[12px]">
        <div className="relative order-1 min-w-0 flex-1 sm:w-[280px] sm:flex-none">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-night-400"
          />
          <input
            type="search"
            aria-label="Search invoices"
            placeholder="Search number, client, title"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={clsx(inputClass, "pl-[36px]")}
          />
        </div>

        <div
          role="group"
          aria-label="Show invoices"
          className="relative order-3 -mx-[2px] flex min-w-0 basis-full gap-[4px] overflow-x-auto px-[2px] [scrollbar-width:none]"
        >
          {FILTERS.filter((f) => f.id !== "cancelled" || counts.cancelled > 0 || filter === "cancelled").map((f) => {
            const selected = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(f.id)}
                className={clsx(
                  "inline-flex h-[36px] shrink-0 items-center gap-[7px] rounded-full px-[14px] text-[13.5px] font-medium transition-colors",
                  selected ? "bg-fg/[0.09] text-night-50" : "text-night-300 hover:bg-fg/[0.04] hover:text-night-50",
                  focusRing,
                )}
              >
                {f.id === "overdue" && counts.overdue > 0 && (
                  <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full bg-warning" />
                )}
                {f.label}
                <span className={clsx("text-[12px] tabular-nums", selected ? "text-night-300" : "text-night-400")}>{counts[f.id]}</span>
              </button>
            );
          })}
        </div>

        <div className="order-2 flex gap-[8px] sm:ml-auto">
          {clients.length > 1 && (
            <Select aria-label="Client" value={client} onChange={(e) => setClient(e.target.value)} className="hidden w-[170px] sm:block">
              <option value="">All clients</option>
              {clients.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          )}
          <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="w-[150px] sm:w-[170px]">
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
              title="Couldn't load your invoices"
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
              <div key={i} className="h-[64px] rounded-[14px] bg-fg/[0.04] motion-safe:animate-pulse" />
            ))}
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-fg/[0.1]">
            <EmptyState icon={ReceiptText} title="No invoices yet" action={newInvoice}>
              Start a draft, check how it looks, then send it.
            </EmptyState>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-fg/[0.1]">
            <EmptyState icon={Search} title="Nothing matches">
              {filter === "overdue" ? "Nothing is overdue. Nice." : "Try another search, or show all invoices."}
            </EmptyState>
          </div>
        ) : (
          <>
            <InvoiceTable invoices={visible} />
            <p className="mt-[12px] px-[4px] text-[12.5px] tabular-nums text-night-400">
              {plural(visible.length, "invoice")} · {formatMoney(shownTotal, 0)} billed
              {shownOwed > 0 && ` · ${formatMoney(shownOwed, 0)} still owed`}
            </p>
          </>
        )}
      </div>

      <NewInvoiceModal open={creating} onClose={() => setCreating(false)} />
    </Page>
  );
}
