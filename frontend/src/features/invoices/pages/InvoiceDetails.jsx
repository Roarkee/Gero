import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { format } from "date-fns";
import {
  ArrowLeft,
  Ban,
  BellRing,
  CircleCheck,
  CopyPlus,
  Download,
  Ellipsis,
  FileX2,
  HandCoins,
  Link2,
  PencilLine,
  Send,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useAuthStore } from "../../../store/authStore";
import { useDeleteInvoice, useInvoice, useInvoiceAction, useRemovePayment, useUpdateInvoice } from "../hooks/useInvoices";
import { clientLink, errorText, savePdf } from "../api/invoices.api";
import {
  InvoiceStatusPill,
  balanceOf,
  dayText,
  daysToDue,
  invoiceName,
  isLate,
  isOpen,
  methodIcon,
  methodLabel,
  whenText,
} from "../invoiceLook";
import InvoiceDocument from "../components/InvoiceDocument";
import DraftEditor from "../components/DraftEditor";
import SendInvoiceModal from "../components/SendInvoiceModal";
import RecordPaymentModal from "../components/RecordPaymentModal";
import ReminderModal from "../components/ReminderModal";
import {
  Button,
  EmptyState,
  Meter,
  Modal,
  Page,
  Panel,
  Spinner,
  focusRing,
  formatMoney,
  menuItemClass,
  menuPanelClass,
  plural,
  toNumber,
} from "@/components/app";

const stamp = (iso) => (iso ? format(new Date(iso), "d MMM yyyy, HH:mm") : "");

function MoreMenu({ items }) {
  const shown = items.filter(Boolean);
  if (!shown.length) return null;
  return (
    <Menu as="div" className="relative">
      <MenuButton
        className={clsx(
          "grid h-[40px] w-[40px] place-items-center rounded-full border border-white/[0.1] text-night-300 transition-colors hover:border-white/25 hover:text-night-50",
          focusRing,
        )}
      >
        <Ellipsis className="h-[17px] w-[17px]" aria-hidden="true" />
        <span className="sr-only">More actions</span>
      </MenuButton>
      <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[6px] w-[220px]")}>
        {shown.map((item) =>
          item === "divider" ? null : (
            <MenuItem key={item.label}>
              <button
                onClick={item.onClick}
                className={clsx(menuItemClass, item.danger && "text-[#f87171] data-[focus]:text-[#f87171]")}
              >
                <item.icon className="h-[15px] w-[15px]" aria-hidden="true" />
                {item.label}
              </button>
            </MenuItem>
          ),
        )}
      </MenuItems>
    </Menu>
  );
}

function Header({ invoice, actions }) {
  return (
    <>
      <Link
        to="/invoices/list"
        className={clsx(
          "inline-flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-400 transition-colors hover:text-night-50",
          focusRing,
        )}
      >
        <ArrowLeft className="h-[14px] w-[14px]" aria-hidden="true" />
        Invoices
      </Link>
      <div className="mt-[18px] flex flex-col gap-[18px] md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-[10px]">
            <span className="font-brand-mono text-[13px] text-night-300">{invoice.invoice_number}</span>
            <InvoiceStatusPill invoice={invoice} />
          </div>
          <h1 className="mt-[8px] text-[24px] font-semibold leading-[1.15] tracking-[-0.03em] text-night-50 sm:text-[30px]">
            {invoiceName(invoice)}
          </h1>
          <p className="mt-[4px] truncate text-[14px] text-night-400">
            {invoice.client ? (
              <Link to={`/clients/${invoice.client}`} className={clsx("rounded-[4px] text-night-300 hover:text-night-50 hover:underline", focusRing)}>
                {invoice.client_name}
              </Link>
            ) : (
              invoice.client_name || "No client yet"
            )}
            {invoice.project_name && ` · ${invoice.project_name}`}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-[8px]">{actions}</div>
      </div>
    </>
  );
}

// ── Sent, paid or cancelled ──────────────────────────────────────────────────

function Timeline({ invoice }) {
  const time = (v) => new Date(v).getTime();
  // Created comes first and the outcome last; the rest by when it happened.
  const events = [{ at: invoice.created_at, label: "Created", order: -Infinity }];
  if (invoice.sent_at) events.push({ at: invoice.sent_at, label: "Sent", order: time(invoice.sent_at) });
  if (invoice.reminded_at) events.push({ at: invoice.reminded_at, label: "Reminder sent", order: time(invoice.reminded_at) });
  (invoice.payments_received || []).forEach((p) =>
    events.push({ day: p.payment_date, label: `${formatMoney(p.amount)} received`, good: true, order: time(`${p.payment_date}T23:59:59`) }),
  );
  if (invoice.status === "paid" && invoice.paid_date) events.push({ day: invoice.paid_date, label: "Paid in full", good: true, order: Infinity });
  if (invoice.status === "cancelled") events.push({ at: invoice.updated_at, label: "Cancelled", order: Infinity });
  events.sort((a, b) => a.order - b.order);

  return (
    <ol className="relative space-y-[14px] before:absolute before:bottom-[6px] before:left-[4px] before:top-[6px] before:w-px before:bg-white/[0.08]">
      {events.map((e, i) => (
        <li key={i} className="relative flex gap-[14px] pl-0">
          <span
            aria-hidden="true"
            className={clsx("relative mt-[5px] h-[9px] w-[9px] shrink-0 rounded-full ring-4 ring-night-800", e.good ? "bg-[#34d399]" : "bg-night-400")}
          />
          <span className="min-w-0">
            <span className="block text-[13.5px] text-night-50">{e.label}</span>
            <span className="block text-[12px] text-night-400">{e.day ? dayText(e.day) : stamp(e.at)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function RecordView({ invoice, from, onRecord, onRemind, onRemovePayment, canRemind }) {
  const total = toNumber(invoice.total_amount);
  const paid = toNumber(invoice.amount_paid);
  const balance = balanceOf(invoice);
  const late = isLate(invoice);
  const payments = invoice.payments_received || [];

  const doc = {
    number: invoice.invoice_number,
    title: invoice.title,
    issueDate: invoice.issue_date,
    dueDate: invoice.due_date,
    from,
    client: { name: invoice.client_name, company: invoice.client_company, email: invoice.client_email },
    items: invoice.items,
    taxRate: invoice.tax_rate,
    note: invoice.description,
    providers: invoice.payment_provider,
    paid,
  };

  return (
    <>
      {late && (
        <div className="mt-[24px] flex flex-col gap-[12px] rounded-[16px] border border-[#fbb315]/25 bg-[#fbb315]/[0.06] p-[16px] sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-[10px] text-[14px] leading-[20px] text-night-50">
            <TriangleAlert className="mt-[2px] h-[16px] w-[16px] shrink-0 text-[#fbb315]" aria-hidden="true" />
            <span>
              {plural(-daysToDue(invoice), "day")} past the due date, with {formatMoney(balance)} still owed.
              {invoice.reminded_at && <span className="text-night-300"> Last reminder {dayText(new Date(invoice.reminded_at))}.</span>}
            </span>
          </p>
          {canRemind && (
            <Button size="sm" variant="secondary" onClick={onRemind} className="self-start sm:self-auto">
              <BellRing className="h-[14px] w-[14px]" aria-hidden="true" />
              Send reminder
            </Button>
          )}
        </div>
      )}

      <div className="mt-[24px] grid gap-[16px] lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <InvoiceDocument doc={doc} className={invoice.status === "cancelled" ? "opacity-60" : undefined} />

        <div className="min-w-0 space-y-[16px]">
          <Panel>
            {invoice.status === "cancelled" ? (
              <>
                <p className="flex items-center gap-[8px] text-[15px] font-medium text-night-50">
                  <Ban className="h-[16px] w-[16px] text-night-400" aria-hidden="true" />
                  Cancelled
                </p>
                <p className="mt-[6px] text-[13.5px] leading-[20px] text-night-400">
                  It stays in your records but doesn't count as owed. Duplicate it if you need to bill again.
                </p>
              </>
            ) : invoice.status === "paid" ? (
              <>
                <p className="flex items-center gap-[8px] text-[15px] font-medium text-[#6ee7b7]">
                  <CircleCheck className="h-[16px] w-[16px]" aria-hidden="true" />
                  Paid in full
                </p>
                <p className="mt-[10px] text-[28px] font-semibold leading-none tracking-[-0.03em] text-night-50">{formatMoney(total)}</p>
                <p className="mt-[8px] text-[13px] text-night-400">{whenText(invoice)}</p>
              </>
            ) : (
              <>
                <p className="text-[13px] text-night-300">Still owed</p>
                <p className="mt-[8px] text-[30px] font-semibold leading-none tracking-[-0.03em] text-night-50">{formatMoney(balance)}</p>
                <p className={clsx("mt-[8px] text-[13px]", late ? "text-[#fcd34d]" : "text-night-400")}>{whenText(invoice)}</p>
                {paid > 0 && (
                  <div className="mt-[14px]">
                    <Meter value={(paid / total) * 100} tone="good" label="Paid so far" />
                    <p className="mt-[6px] text-[12.5px] tabular-nums text-night-400">
                      {formatMoney(paid)} of {formatMoney(total)} paid
                    </p>
                  </div>
                )}
                <Button variant="primary" className="mt-[18px] w-full" onClick={onRecord}>
                  <HandCoins className="h-[16px] w-[16px]" aria-hidden="true" />
                  Record payment
                </Button>
              </>
            )}
          </Panel>

          {payments.length > 0 && (
            <Panel title="Payments" description={plural(payments.length, "payment")}>
              <ul className="-mx-[4px] divide-y divide-white/[0.05]">
                {payments.map((p) => {
                  const Icon = methodIcon(p.method);
                  return (
                    <li key={p.id} className="flex items-center gap-[12px] px-[4px] py-[10px]">
                      <span className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full bg-white/[0.05] text-night-300">
                        <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] tabular-nums text-night-50">{formatMoney(p.amount)}</span>
                        <span className="block truncate text-[12.5px] text-night-400" title={p.notes || undefined}>
                          {dayText(p.payment_date)} · {methodLabel(p.method)}
                          {p.notes ? ` · ${p.notes}` : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemovePayment(p)}
                        className={clsx(
                          "grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-[#f87171]/10 hover:text-[#f87171]",
                          focusRing,
                        )}
                      >
                        <Trash2 className="h-[14px] w-[14px]" aria-hidden="true" />
                        <span className="sr-only">Remove payment of {formatMoney(p.amount)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}

          <Panel title="History">
            <Timeline invoice={invoice} />
          </Panel>
        </div>
      </div>
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: invoice, isLoading, isError, error, refetch } = useInvoice(id);

  const [dialog, setDialog] = useState(null); // send · record · remind · cancel · delete · edit · removePayment
  const [payment, setPayment] = useState(null);
  const [busyPdf, setBusyPdf] = useState(false);

  const remove = useDeleteInvoice();
  const cancel = useInvoiceAction("cancelInvoice");
  const duplicate = useInvoiceAction("duplicateInvoice");
  const update = useUpdateInvoice();
  const removePayment = useRemovePayment();

  const close = () => setDialog(null);
  const from = {
    name: [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email,
    email: user?.email,
  };

  if (isLoading) {
    return (
      <Page>
        <div className="h-[16px] w-[90px] rounded-full bg-white/[0.05] motion-safe:animate-pulse" />
        <div className="mt-[24px] h-[36px] w-[320px] max-w-full rounded-[10px] bg-white/[0.05] motion-safe:animate-pulse" />
        <div className="mt-[28px] h-[480px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />
      </Page>
    );
  }

  if (isError || !invoice) {
    const missing = error?.response?.status === 404;
    return (
      <Page>
        <EmptyState
          icon={missing ? FileX2 : TriangleAlert}
          title={missing ? "Invoice not found" : "Couldn't load this invoice"}
          action={
            missing ? (
              <Button variant="secondary" onClick={() => navigate("/invoices/list")}>
                All invoices
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            )
          }
        >
          {missing ? "It may have been deleted." : "Check your connection and try again."}
        </EmptyState>
      </Page>
    );
  }

  const open = isOpen(invoice);
  const hasPayments = toNumber(invoice.amount_paid) > 0;
  const canRemind = open && !!invoice.client_email;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(clientLink(invoice));
      toast.success("Client link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const pdf = async (target = invoice) => {
    setBusyPdf(true);
    try {
      await savePdf(target);
    } catch {
      toast.error("Couldn't download the PDF");
    } finally {
      setBusyPdf(false);
    }
  };

  const copyToDraft = async () => {
    try {
      const result = await duplicate.mutateAsync(invoice.id);
      toast.success("Copied to a new draft");
      navigate(`/invoices/${result.id}`);
    } catch (err) {
      toast.error(errorText(err, "Couldn't copy the invoice"));
    }
  };

  const confirm = async () => {
    try {
      if (dialog === "delete") {
        await remove.mutateAsync(invoice.id);
        toast.success(invoice.status === "draft" ? "Draft deleted" : "Invoice deleted");
        navigate("/invoices/list");
        return;
      }
      if (dialog === "cancel") {
        await cancel.mutateAsync(invoice.id);
        toast.success("Invoice cancelled");
      }
      if (dialog === "edit") {
        await update.mutateAsync({ id: invoice.id, status: "draft" });
        toast.success("Back to draft. Send it again when you're done.");
      }
      if (dialog === "removePayment") {
        await removePayment.mutateAsync(payment.id);
        toast.success("Payment removed");
      }
      close();
    } catch (err) {
      toast.error(errorText(err, "That didn't work"));
    }
  };

  const confirmBusy = remove.isPending || cancel.isPending || update.isPending || removePayment.isPending;

  const CONFIRMS = {
    delete: {
      title: invoice.status === "draft" ? "Delete this draft?" : "Delete this invoice?",
      description:
        invoice.status === "draft"
          ? "It was never sent, so your client won't notice. Tracked time on it can be billed again."
          : "It's removed from your records for good.",
      button: "Delete",
      icon: Trash2,
    },
    cancel: {
      title: `Cancel ${invoice.invoice_number}?`,
      description:
        "It stays in your records, marked cancelled, and no longer counts as owed. Tracked time on it can be billed again. You can't undo this.",
      button: "Cancel invoice",
      keep: "Keep it",
      icon: Ban,
    },
    edit: {
      title: "Edit this invoice?",
      description: "It goes back to being a draft and your client's link stops working until you send it again.",
      button: "Edit invoice",
      icon: PencilLine,
      safe: true,
    },
    removePayment: payment && {
      title: "Remove this payment?",
      description: `${formatMoney(payment.amount)} received on ${dayText(payment.payment_date)} comes off the invoice, and that amount shows as owed again. Use this for a payment recorded by mistake.`,
      button: "Remove payment",
      icon: Trash2,
    },
  };
  const ask = CONFIRMS[dialog];

  const moreItems =
    invoice.status === "draft"
      ? [
          { label: "Download PDF", icon: Download, onClick: () => pdf() },
          { label: "Duplicate", icon: CopyPlus, onClick: copyToDraft },
          { label: "Delete draft", icon: Trash2, danger: true, onClick: () => setDialog("delete") },
        ]
      : [
          canRemind && { label: "Send reminder", icon: BellRing, onClick: () => setDialog("remind") },
          invoice.status !== "cancelled" && { label: "Copy client link", icon: Link2, onClick: copyLink },
          { label: "Download PDF", icon: Download, onClick: () => pdf() },
          { label: "Duplicate", icon: CopyPlus, onClick: copyToDraft },
          (invoice.status === "sent" || invoice.status === "overdue") &&
            !hasPayments && { label: "Edit invoice", icon: PencilLine, onClick: () => setDialog("edit") },
          open && !hasPayments && { label: "Cancel invoice", icon: Ban, danger: true, onClick: () => setDialog("cancel") },
          invoice.status === "cancelled" &&
            !hasPayments && { label: "Delete invoice", icon: Trash2, danger: true, onClick: () => setDialog("delete") },
        ];

  return (
    <Page>
      {invoice.status === "draft" ? (
        <DraftEditor
          key={invoice.id}
          invoice={invoice}
          from={from}
          renderHeader={({ dirty, saving, save }) => (
            <Header
              invoice={invoice}
              actions={
                <>
                  <MoreMenu items={moreItems} />
                  {dirty && (
                    <Button variant="secondary" onClick={() => save()} disabled={saving}>
                      Save draft
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    disabled={saving}
                    onClick={async () => {
                      const saved = await save({ quiet: true });
                      if (!saved) return;
                      if (!saved.client) return toast.error("Choose who the invoice is for first.");
                      if (!(saved.items || []).length || toNumber(saved.total_amount) <= 0)
                        return toast.error("Add at least one line with an amount first.");
                      setDialog("send");
                    }}
                  >
                    {saving ? <Spinner /> : <Send className="h-[15px] w-[15px]" aria-hidden="true" />}
                    Send
                  </Button>
                </>
              }
            />
          )}
        />
      ) : (
        <>
          <Header
            invoice={invoice}
            actions={
              <>
                <MoreMenu items={moreItems} />
                {open ? (
                  <Button variant="primary" onClick={() => setDialog("record")}>
                    <HandCoins className="h-[16px] w-[16px]" aria-hidden="true" />
                    Record payment
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => pdf()} disabled={busyPdf}>
                    {busyPdf ? <Spinner /> : <Download className="h-[15px] w-[15px]" aria-hidden="true" />}
                    PDF
                  </Button>
                )}
              </>
            }
          />
          <RecordView
            invoice={invoice}
            from={from}
            canRemind={canRemind}
            onRecord={() => setDialog("record")}
            onRemind={() => setDialog("remind")}
            onRemovePayment={(p) => {
              setPayment(p);
              setDialog("removePayment");
            }}
          />
        </>
      )}

      <SendInvoiceModal open={dialog === "send"} onClose={close} invoice={invoice} />
      <RecordPaymentModal open={dialog === "record"} onClose={close} invoice={invoice} />
      <ReminderModal open={dialog === "remind"} onClose={close} invoice={invoice} email={invoice.client_email} />
      <Modal
        open={!!ask}
        onClose={close}
        size="sm"
        icon={ask?.icon}
        tone={ask?.safe ? undefined : "danger"}
        title={ask?.title}
        description={ask?.description}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {ask?.keep || "Cancel"}
            </Button>
            <Button variant={ask?.safe ? "primary" : "danger"} onClick={confirm} disabled={confirmBusy}>
              {confirmBusy && <Spinner />}
              {ask?.button}
            </Button>
          </>
        }
      />
    </Page>
  );
}
