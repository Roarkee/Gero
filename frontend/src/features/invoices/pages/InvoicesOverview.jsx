import { useMemo, useState } from "react";
import { BellRing, CalendarCheck, CircleCheck, FilePen, FilePlus2, ReceiptText, Send, TriangleAlert, Clock } from "lucide-react";
import { format } from "date-fns";

import { useInvoices, usePayments } from "../hooks/useInvoices";
import { useClients } from "../../clients/hooks/useClients";
import { balanceOf, daysToDue, isLate, isOpen, toDay } from "../invoiceLook";
import InvoiceLine from "../components/InvoiceLine";
import MoneyInChart from "../components/MoneyInChart";
import NewInvoiceModal from "../components/NewInvoiceModal";
import ReminderModal from "../components/ReminderModal";
import {
  Button,
  EmptyState,
  Page,
  PageHeader,
  Panel,
  PanelLink,
  Stat,
  formatMoney,
  plural,
  toNumber,
} from "@/components/app";

const STEPS = [
  { icon: FilePen, title: "Start a draft", text: "Pick the client and say what it's for." },
  { icon: Clock, title: "Add the work", text: "Type in lines, or pull in time you tracked." },
  { icon: Send, title: "Send it", text: "By email from Gero, or share the link on WhatsApp." },
  { icon: CircleCheck, title: "Get paid", text: "Record payments as they come in." },
];

function FirstInvoice({ onNew }) {
  return (
    <div className="mt-[28px] rounded-[24px] border border-white/[0.06] bg-night-800 p-[24px] sm:p-[36px]">
      <div className="max-w-[520px]">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-night-50">Send your first invoice</h2>
        <p className="mt-[6px] text-[14px] leading-[21px] text-night-300">
          You'll see the invoice exactly as your client will, before anything goes out.
        </p>
      </div>
      <ol className="mt-[24px] grid gap-[12px] sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-[16px] border border-white/[0.06] bg-night-900/60 p-[16px]">
            <span className="flex items-center gap-[10px]">
              <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-white/[0.05] text-night-50">
                <step.icon className="h-[15px] w-[15px]" aria-hidden="true" />
              </span>
              <span className="font-brand-mono text-[12px] text-night-400">0{i + 1}</span>
            </span>
            <p className="mt-[12px] text-[14px] font-medium text-night-50">{step.title}</p>
            <p className="mt-[3px] text-[13px] leading-[19px] text-night-400">{step.text}</p>
          </li>
        ))}
      </ol>
      <Button variant="primary" className="mt-[24px]" onClick={onNew}>
        <FilePlus2 className="h-[16px] w-[16px]" aria-hidden="true" />
        New invoice
      </Button>
    </div>
  );
}

export default function InvoicesOverview() {
  const { data: invoices = [], isLoading, isError, refetch } = useInvoices();
  const { data: payments = [] } = usePayments();
  const { data: clients = [] } = useClients();
  const [creating, setCreating] = useState(false);
  const [reminding, setReminding] = useState(null);

  const emails = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c.email])), [clients]);

  const view = useMemo(() => {
    const open = invoices.filter(isOpen);
    const late = open.filter(isLate).sort((a, b) => daysToDue(a) - daysToDue(b));
    const soon = open
      .filter((i) => !isLate(i) && daysToDue(i) !== null && daysToDue(i) <= 14)
      .sort((a, b) => daysToDue(a) - daysToDue(b));
    const drafts = invoices.filter((i) => i.status === "draft").sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const thisMonth = format(new Date(), "yyyy-MM");
    const lastMonth = format(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1), "yyyy-MM");
    const sumMonth = (key) =>
      payments.filter((p) => toDay(p.payment_date) && format(toDay(p.payment_date), "yyyy-MM") === key);
    const paidNow = sumMonth(thisMonth);
    const paidBefore = sumMonth(lastMonth).reduce((s, p) => s + toNumber(p.amount), 0);

    return {
      open,
      late,
      soon,
      drafts,
      owed: open.reduce((s, i) => s + balanceOf(i), 0),
      lateOwed: late.reduce((s, i) => s + balanceOf(i), 0),
      paidNow: paidNow.reduce((s, p) => s + toNumber(p.amount), 0),
      paidNowCount: paidNow.length,
      paidBefore,
    };
  }, [invoices, payments]);

  const summary = [
    view.open.length ? `${view.open.length} waiting to be paid` : null,
    view.drafts.length ? plural(view.drafts.length, "draft") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const newInvoice = (
    <Button variant="primary" onClick={() => setCreating(true)}>
      <FilePlus2 className="h-[16px] w-[16px]" aria-hidden="true" />
      New invoice
    </Button>
  );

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
        >
          Check your connection and try again.
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="Invoices"
        description={isLoading ? "Loading your invoices…" : summary || "Bill your clients and see what's been paid."}
        actions={invoices.length > 0 && newInvoice}
      />

      {isLoading ? (
        <div className="mt-[28px] grid gap-[12px] sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[124px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <FirstInvoice onNew={() => setCreating(true)} />
      ) : (
        <>
          <div className="mt-[28px] grid grid-cols-2 gap-[12px] lg:grid-cols-3">
            <Stat
              label="Owed to you"
              value={formatMoney(view.owed, 0)}
              valueClassName="text-[22px] sm:text-[28px]"
              note={view.open.length ? `On ${plural(view.open.length, "invoice")}` : "Nothing owed right now"}
            />
            <Stat
              label="Overdue"
              value={formatMoney(view.lateOwed, 0)}
              valueClassName={view.late.length ? "text-[22px] text-[#fcd34d] sm:text-[28px]" : "text-[22px] sm:text-[28px]"}
              note={view.late.length ? `${plural(view.late.length, "invoice")} past the due date` : "Nothing late"}
            />
            <Stat
              label="Paid this month"
              value={formatMoney(view.paidNow, 0)}
              className="col-span-2 lg:col-span-1"
              valueClassName="text-[22px] sm:text-[28px]"
              note={
                view.paidNowCount
                  ? `${plural(view.paidNowCount, "payment")} · ${formatMoney(view.paidBefore, 0)} last month`
                  : view.paidBefore
                    ? `${formatMoney(view.paidBefore, 0)} last month`
                    : "No payments yet this month"
              }
            />
          </div>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <Panel
              title="Overdue"
              description={view.late.length ? "Past the due date and still unpaid." : null}
              action={view.late.length > 5 && <PanelLink to="/invoices/list?show=overdue">All overdue</PanelLink>}
            >
              {view.late.length === 0 ? (
                <EmptyState icon={CircleCheck} title="Nothing overdue" className="py-[24px]">
                  Invoices that pass their due date unpaid show up here, ready for a reminder.
                </EmptyState>
              ) : (
                <ul className="-mx-[8px] divide-y divide-white/[0.05]">
                  {view.late.slice(0, 5).map((invoice) => (
                    <InvoiceLine
                      key={invoice.id}
                      invoice={invoice}
                      action={
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setReminding(invoice)}
                          disabled={!emails[invoice.client]}
                          title={emails[invoice.client] ? undefined : "This client has no email address"}
                        >
                          <BellRing className="h-[14px] w-[14px]" aria-hidden="true" />
                          <span className="hidden sm:inline">Remind</span>
                          <span className="sr-only sm:hidden">Send a reminder</span>
                        </Button>
                      }
                    />
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Due soon" description={view.soon.length ? "In the next 14 days." : null}>
              {view.soon.length === 0 ? (
                <EmptyState icon={CalendarCheck} title="Nothing due in the next two weeks" className="py-[24px]">
                  {view.open.length ? "Your other sent invoices are due later." : "Sent invoices show here as their due date gets close."}
                </EmptyState>
              ) : (
                <ul className="-mx-[8px] divide-y divide-white/[0.05]">
                  {view.soon.slice(0, 5).map((invoice) => (
                    <InvoiceLine key={invoice.id} invoice={invoice} />
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <Panel title="Money in" description="Payments received, last 6 months." action={<PanelLink to="/invoices/insights">Insights</PanelLink>}>
              <MoneyInChart payments={payments} count={6} />
            </Panel>

            <Panel
              title="Drafts"
              description={view.drafts.length ? "Not sent yet." : null}
              action={view.drafts.length > 5 && <PanelLink to="/invoices/list?show=draft">All drafts</PanelLink>}
            >
              {view.drafts.length === 0 ? (
                <EmptyState icon={ReceiptText} title="No drafts" className="py-[24px]">
                  Invoices you've started but not sent wait here.
                </EmptyState>
              ) : (
                <ul className="-mx-[8px] divide-y divide-white/[0.05]">
                  {view.drafts.slice(0, 5).map((invoice) => (
                    <InvoiceLine key={invoice.id} invoice={invoice} amount="total" />
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}

      <NewInvoiceModal open={creating} onClose={() => setCreating(false)} />
      <ReminderModal
        open={!!reminding}
        onClose={() => setReminding(null)}
        invoice={reminding}
        email={reminding ? emails[reminding.client] : null}
      />
    </Page>
  );
}
