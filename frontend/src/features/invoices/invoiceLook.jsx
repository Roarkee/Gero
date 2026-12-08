// How invoices read across the app: status names, due dates, balances and
// payment methods, in the words a freelancer would use.
import { addDays, differenceInCalendarDays, format, isThisYear, parseISO } from "date-fns";
import { Banknote, CircleEllipsis, CreditCard, Landmark, Smartphone } from "lucide-react";

import { Pill, plural, toNumber } from "@/components/app";

export const OPEN = ["sent", "overdue", "partly_paid"];

export const INVOICE_STATUS = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "accent" },
  partly_paid: { label: "Part paid", tone: "accent" },
  paid: { label: "Paid", tone: "good" },
  overdue: { label: "Overdue", tone: "warning" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const statusOf = (status) => INVOICE_STATUS[status] || { label: status || "Unknown", tone: "neutral" };

export const isOpen = (invoice) => OPEN.includes(invoice?.status);

// Dates from the API are plain days ("2026-12-08"): read them as local days.
export const toDay = (value) => (value ? (value instanceof Date ? value : parseISO(value)) : null);

export const dayText = (value) => {
  const d = toDay(value);
  if (!d) return "";
  return format(d, isThisYear(d) ? "d MMM" : "d MMM yyyy");
};

export const longDay = (value) => {
  const d = toDay(value);
  return d ? format(d, "d MMMM yyyy") : "";
};

export const isoDay = (date) => format(date, "yyyy-MM-dd");
export const todayIso = () => isoDay(new Date());
export const inDaysIso = (days, from = new Date()) => isoDay(addDays(toDay(from) || new Date(), days));

export const balanceOf = (invoice) => Math.max(0, toNumber(invoice?.total_amount) - toNumber(invoice?.amount_paid));

// Days until it's due: negative once it's late.
export const daysToDue = (invoice) => {
  const due = toDay(invoice?.due_date);
  return due ? differenceInCalendarDays(due, new Date()) : null;
};

// Open and past its due date, whatever the stored status says.
export const isLate = (invoice) => isOpen(invoice) && daysToDue(invoice) !== null && daysToDue(invoice) < 0;

export const invoiceName = (invoice) => invoice?.title || invoice?.project_name || invoice?.invoice_number || "Invoice";

// One short line on where an invoice stands in time.
export function whenText(invoice) {
  if (!invoice) return "";
  if (invoice.status === "draft") return "Not sent yet";
  if (invoice.status === "cancelled") return "Cancelled";
  if (invoice.status === "paid") return invoice.paid_date ? `Paid ${dayText(invoice.paid_date)}` : "Paid";
  const days = daysToDue(invoice);
  if (days === null) return "";
  if (days < 0) return `${plural(-days, "day")} late`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days <= 14) return `Due in ${days} days`;
  return `Due ${dayText(invoice.due_date)}`;
}

export function InvoiceStatusPill({ invoice, status, className }) {
  const look = statusOf(status ?? invoice?.status);
  return (
    <Pill tone={look.tone} dot className={className}>
      {look.label}
    </Pill>
  );
}

// What a payment came in as. Stored as plain words, so older records in
// snake_case still read well.
export const METHODS = [
  { value: "Mobile money", label: "Mobile money", icon: Smartphone },
  { value: "Bank transfer", label: "Bank transfer", icon: Landmark },
  { value: "Cash", label: "Cash", icon: Banknote },
  { value: "Card", label: "Card", icon: CreditCard },
  { value: "Other", label: "Other", icon: CircleEllipsis },
];

export function methodLabel(method) {
  if (!method) return "Payment";
  const words = String(method).replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

export const methodIcon = (method) => METHODS.find((m) => m.value === methodLabel(method))?.icon || CircleEllipsis;

// Payment methods set up in Settings, as a client would read them.
export const PROVIDER_LABEL = {
  mtn_momo: "MTN Mobile Money",
  vodafone_cash: "Vodafone Cash",
  hubtel: "Hubtel",
  bank: "Bank transfer",
  paystack: "Card or mobile money online",
  flutterwave: "Flutterwave",
  stripe: "Card",
  paypal: "PayPal",
};

export const DETAIL_LABEL = {
  phone_number: "Number",
  account_name: "Name",
  bank_name: "Bank",
  account_number: "Account",
};

// The details a client needs to pay into a method, from its settings. Matches
// what the server puts on the invoice: gateway keys are never shown.
const PUBLIC_KEYS = {
  mtn_momo: ["phone_number", "account_name"],
  vodafone_cash: ["phone_number", "account_name"],
  hubtel: ["phone_number", "account_name"],
  bank: ["bank_name", "account_number", "account_name"],
};

export function publicDetails(provider) {
  const keys = PUBLIC_KEYS[provider?.provider_type] || [];
  let config = {};
  try {
    config = typeof provider?.encrypted_config === "string" ? JSON.parse(provider.encrypted_config || "{}") : provider?.encrypted_config || {};
  } catch {
    config = {};
  }
  return Object.fromEntries(keys.filter((k) => config[k]).map((k) => [k, config[k]]));
}
