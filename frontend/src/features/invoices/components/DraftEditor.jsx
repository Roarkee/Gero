import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { differenceInCalendarDays } from "date-fns";
import { Clock, Eye, PencilLine, Percent, Plus, Settings2, Trash2, X } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useClients } from "../../clients/hooks/useClients";
import { useProjects } from "../../projects/hooks/useProjects";
import { usePaymentProviders } from "../../payments/hooks/usePayments";
import { useUpdateInvoice } from "../hooks/useInvoices";
import { errorText } from "../api/invoices.api";
import { PROVIDER_LABEL, inDaysIso, publicDetails, toDay, todayIso } from "../invoiceLook";
import InvoiceDocument, { totalsOf } from "./InvoiceDocument";
import AddTimeModal from "./AddTimeModal";
import {
  Button,
  Field,
  MoneyInput,
  Panel,
  Segmented,
  Select,
  Spinner,
  focusRing,
  formatMoney,
  inputClass,
  textareaClass,
  toNumber,
} from "@/components/app";

let nextKey = 1;
const newLine = () => ({ key: `new-${nextKey++}`, id: null, description: "", quantity: "1", rate: "", fromTime: false });

export const fromInvoice = (inv) => ({
  client: inv.client ? String(inv.client) : "",
  project: inv.project ? String(inv.project) : "",
  title: inv.title || "",
  issue_date: inv.issue_date || todayIso(),
  due_date: inv.due_date || inDaysIso(14),
  items: (inv.items || []).map((it) => ({
    key: `item-${it.id}`,
    id: it.id,
    description: it.description || "",
    quantity: String(toNumber(it.quantity)),
    rate: toNumber(it.rate).toFixed(2),
    fromTime: (it.time_entries || []).length > 0,
  })),
  tax_rate: toNumber(inv.tax_rate) ? String(toNumber(inv.tax_rate)) : "",
  showTax: toNumber(inv.tax_rate) > 0,
  description: inv.description || "",
  providers: (inv.payment_provider || []).map((p) => p.id),
});

const hasContent = (line) => line.description.trim() || toNumber(line.rate) > 0;

// What gets saved. Blank lines are left out, so adding one isn't an unsaved change.
export const payloadOf = (form) => ({
  client: form.client ? Number(form.client) : null,
  project: form.project ? Number(form.project) : null,
  title: form.title.trim(),
  issue_date: form.issue_date,
  due_date: form.due_date,
  tax_rate: (form.showTax ? toNumber(form.tax_rate) : 0).toFixed(2),
  description: form.description,
  items: form.items.filter(hasContent).map((line) => ({
    ...(line.id ? { id: line.id } : {}),
    description: line.description.trim(),
    quantity: toNumber(line.quantity).toFixed(2),
    rate: toNumber(line.rate).toFixed(2),
  })),
  payment_provider_ids: [...form.providers].sort((a, b) => a - b),
});

const same = (a, b) => JSON.stringify(payloadOf(a)) === JSON.stringify(payloadOf(b));

function problemWith(form) {
  if (!form.title.trim()) return "Say what the invoice is for.";
  if (!form.issue_date || !form.due_date) return "Pick the invoice and due dates.";
  if (form.due_date < form.issue_date) return "The due date can't be before the invoice date.";
  for (const line of form.items.filter(hasContent)) {
    if (!line.description.trim()) return "Every line needs a description.";
    if (toNumber(line.quantity) <= 0) return `"${line.description.trim()}" needs a quantity above zero.`;
    if (toNumber(line.rate) < 0) return `"${line.description.trim()}" can't have a negative rate.`;
  }
  if (form.showTax && (toNumber(form.tax_rate) < 0 || toNumber(form.tax_rate) > 100)) return "Tax should be between 0 and 100%.";
  return null;
}

const TERMS = [
  { value: 0, label: "On receipt" },
  { value: 7, label: "7 days" },
  { value: 14, label: "14 days" },
  { value: 30, label: "30 days" },
];

function LineEditor({ line, index, onChange, onRemove, autoFocus }) {
  const amount = Math.round(toNumber(line.quantity) * toNumber(line.rate) * 100) / 100;
  return (
    <li className="py-[14px] first:pt-0">
      <div className="flex items-start gap-[8px]">
        <div className="min-w-0 flex-1">
          <label htmlFor={`line-${line.key}`} className="sr-only">
            Line {index + 1} description
          </label>
          <input
            id={`line-${line.key}`}
            className={inputClass}
            value={line.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="What you did, e.g. Homepage design"
            maxLength={200}
            autoFocus={autoFocus}
          />
        </div>
        <button
          type="button"
          onClick={onRemove}
          className={clsx(
            "grid h-[40px] w-[36px] shrink-0 place-items-center rounded-[10px] text-night-400 transition-colors hover:bg-[#f87171]/10 hover:text-[#f87171]",
            focusRing,
          )}
        >
          <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
          <span className="sr-only">Remove line {index + 1}</span>
        </button>
      </div>
      <div className="mt-[8px] flex items-center gap-[8px] pr-[44px]">
        <div className="w-[84px] shrink-0">
          <label htmlFor={`qty-${line.key}`} className="mb-[4px] block text-[12px] text-night-400">
            {line.fromTime ? "Hours" : "Qty"}
          </label>
          <input
            id={`qty-${line.key}`}
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            className={clsx(inputClass, "tabular-nums")}
            value={line.quantity}
            onChange={(e) => onChange({ quantity: e.target.value })}
          />
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor={`rate-${line.key}`} className="mb-[4px] block text-[12px] text-night-400">
            {line.fromTime ? "Hourly rate" : "Price"}
          </label>
          <MoneyInput id={`rate-${line.key}`} value={line.rate} onChange={(e) => onChange({ rate: e.target.value })} />
        </div>
        <div className="w-[96px] shrink-0 text-right">
          <span className="mb-[4px] block text-[12px] text-night-400">Amount</span>
          <span className="block h-[40px] text-[14px] leading-[40px] tabular-nums text-night-50">{formatMoney(amount)}</span>
        </div>
      </div>
      {line.fromTime && (
        <p className="mt-[6px] flex items-center gap-[6px] text-[12px] text-night-400">
          <Clock className="h-[12px] w-[12px]" aria-hidden="true" />
          From tracked time
        </p>
      )}
    </li>
  );
}

// A draft, edited in place with the client's view beside it. The page header
// (with Send) is rendered by the parent through `renderHeader`.
export default function DraftEditor({ invoice, from, renderHeader }) {
  const update = useUpdateInvoice();
  const { data: clients = [] } = useClients();
  const { projectsQuery } = useProjects();
  const { data: providers = [], isLoading: loadingProviders } = usePaymentProviders();

  const baseline = useMemo(() => fromInvoice(invoice), [invoice]);
  const [form, setForm] = useState(baseline);
  const [view, setView] = useState("edit");
  const [addingTime, setAddingTime] = useState(false);
  const [focusKey, setFocusKey] = useState(null);
  const lastBaseline = useRef(baseline);

  const dirty = !same(form, baseline);

  // Fresh data from the server (time added, a save): take it, unless there are unsaved edits.
  useEffect(() => {
    if (lastBaseline.current === baseline) return;
    const hadEdits = !same(form, lastBaseline.current);
    lastBaseline.current = baseline;
    if (!hadEdits) setForm(baseline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseline]);

  // Closing the tab with unsaved edits asks first.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setLine = (key, patch) => setForm((f) => ({ ...f, items: f.items.map((l) => (l.key === key ? { ...l, ...patch } : l)) }));

  const sortedClients = useMemo(() => [...clients].sort((a, b) => a.name.localeCompare(b.name)), [clients]);
  const client = clients.find((c) => String(c.id) === form.client);
  const projects = useMemo(() => {
    const raw = projectsQuery.data;
    return (raw?.results || raw || []).filter((p) => form.client && String(p.client) === form.client);
  }, [projectsQuery.data, form.client]);

  const term = differenceInCalendarDays(toDay(form.due_date), toDay(form.issue_date));
  const totals = totalsOf(form.items, form.showTax ? form.tax_rate : 0);
  const activeProviders = providers.filter((p) => p.is_active !== false);

  // Save the draft. Resolves to the saved invoice, or null if it couldn't be saved.
  const save = async ({ quiet = false } = {}) => {
    if (!dirty) return invoice;
    const problem = problemWith(form);
    if (problem) {
      toast.error(problem);
      setView("edit");
      return null;
    }
    try {
      const saved = await update.mutateAsync({ id: invoice.id, ...payloadOf(form) });
      lastBaseline.current = fromInvoice(saved);
      setForm(lastBaseline.current);
      if (!quiet) toast.success("Draft saved");
      return saved;
    } catch (err) {
      toast.error(errorText(err, "Couldn't save the draft"));
      return null;
    }
  };

  const openAddTime = async () => {
    if (dirty && !(await save({ quiet: true }))) return;
    setAddingTime(true);
  };

  const addLine = () => {
    const line = newLine();
    setFocusKey(line.key);
    setForm((f) => ({ ...f, items: [...f.items, line] }));
  };

  const doc = {
    number: invoice.invoice_number,
    title: form.title.trim(),
    issueDate: form.issue_date,
    dueDate: form.due_date,
    from,
    client: client
      ? { name: client.name, company: client.company_name, email: client.email }
      : { name: invoice.client_name, company: invoice.client_company, email: invoice.client_email },
    items: form.items,
    taxRate: form.showTax ? form.tax_rate : 0,
    note: form.description,
    providers: providers
      .filter((p) => form.providers.includes(p.id))
      .map((p) => ({ id: p.id, provider_type: p.provider_type, display_name: p.display_name, details: publicDetails(p) })),
    paid: 0,
  };

  const preview = (
    <div className="xl:sticky xl:top-[24px]">
      <p className="mb-[10px] flex items-center gap-[8px] text-[12.5px] text-night-400">
        <Eye className="h-[14px] w-[14px]" aria-hidden="true" />
        What {client?.name || "your client"} will see
      </p>
      <InvoiceDocument doc={doc} compact className="hidden xl:block" />
      <InvoiceDocument doc={doc} className="xl:hidden" />
    </div>
  );

  return (
    <>
      {renderHeader({ dirty, saving: update.isPending, save, total: totals.total })}

      {/* Phones and small laptops switch between the form and the preview. */}
      <Segmented
        label="Show"
        className="mt-[24px] xl:hidden"
        value={view}
        onChange={setView}
        options={[
          { value: "edit", label: "Edit", icon: PencilLine },
          { value: "preview", label: "Preview", icon: Eye },
        ]}
      />

      <div className="mt-[20px] grid gap-[24px] xl:mt-[28px] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={clsx("min-w-0 space-y-[16px]", view === "preview" && "hidden xl:block")}>
          <Panel title="Who and when">
            <div className="grid gap-[14px] sm:grid-cols-2">
              <Field label="Client" htmlFor="d-client">
                <Select
                  id="d-client"
                  value={form.client}
                  onChange={(e) => {
                    const next = e.target.value;
                    const keepProject = projects.some((p) => String(p.id) === form.project && String(p.client) === next);
                    set({ client: next, project: keepProject ? form.project : "" });
                  }}
                >
                  <option value="">Choose a client</option>
                  {sortedClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Project" htmlFor="d-project">
                <Select
                  id="d-project"
                  value={form.project}
                  onChange={(e) => set({ project: e.target.value })}
                  disabled={!form.client || (!projects.length && !form.project)}
                >
                  <option value="">No project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="What it's for" htmlFor="d-title" className="sm:col-span-2">
                <input
                  id="d-title"
                  className={inputClass}
                  value={form.title}
                  onChange={(e) => set({ title: e.target.value })}
                  placeholder="Website redesign, March retainer…"
                  maxLength={200}
                />
              </Field>
              <Field label="Invoice date" htmlFor="d-issue">
                <input
                  id="d-issue"
                  type="date"
                  className={inputClass}
                  value={form.issue_date}
                  onChange={(e) => {
                    const issue = e.target.value;
                    // Keep the same payment terms when the invoice date moves.
                    set({ issue_date: issue, due_date: issue && Number.isFinite(term) ? inDaysIso(Math.max(term, 0), issue) : form.due_date });
                  }}
                />
              </Field>
              <Field label="Due date" htmlFor="d-due">
                <input
                  id="d-due"
                  type="date"
                  className={inputClass}
                  value={form.due_date}
                  min={form.issue_date}
                  onChange={(e) => set({ due_date: e.target.value })}
                />
              </Field>
              <div className="sm:col-span-2">
                <Segmented
                  label="Payment due"
                  value={TERMS.some((t) => t.value === term) ? term : null}
                  onChange={(days) => set({ due_date: inDaysIso(days, form.issue_date) })}
                  options={TERMS}
                />
              </div>
            </div>
          </Panel>

          <Panel
            title="Work"
            description={form.project ? "Type in lines, or add time you tracked on the project." : "What you're billing for."}
            action={
              form.project ? (
                <Button size="sm" variant="secondary" onClick={openAddTime} disabled={update.isPending}>
                  <Clock className="h-[14px] w-[14px]" aria-hidden="true" />
                  Add tracked time
                </Button>
              ) : null
            }
          >
            {form.items.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-white/[0.1] px-[16px] py-[22px] text-center">
                <p className="text-[14px] text-night-50">No lines yet</p>
                <p className="mt-[4px] text-[13px] text-night-400">
                  {form.project ? "Add a line for each piece of work, or pull in your tracked time." : "Add a line for each piece of work."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.05]">
                {form.items.map((line, i) => (
                  <LineEditor
                    key={line.key}
                    line={line}
                    index={i}
                    autoFocus={line.key === focusKey}
                    onChange={(patch) => setLine(line.key, patch)}
                    onRemove={() => setForm((f) => ({ ...f, items: f.items.filter((l) => l.key !== line.key) }))}
                  />
                ))}
              </ul>
            )}

            <div className="mt-[14px] flex flex-wrap items-center gap-[8px]">
              <Button size="sm" variant="secondary" onClick={addLine}>
                <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
                Add line
              </Button>
              {!form.showTax && (
                <Button size="sm" variant="ghost" onClick={() => set({ showTax: true, tax_rate: form.tax_rate || "" })}>
                  <Percent className="h-[14px] w-[14px]" aria-hidden="true" />
                  Add tax
                </Button>
              )}
            </div>

            <dl className="mt-[18px] space-y-[8px] border-t border-white/[0.06] pt-[16px] text-[13.5px]">
              {form.showTax && (
                <>
                  <div className="flex justify-between gap-[12px]">
                    <dt className="text-night-300">Subtotal</dt>
                    <dd className="tabular-nums text-night-50">{formatMoney(totals.subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <dt className="flex items-center gap-[8px] text-night-300">
                      <label htmlFor="d-tax">Tax</label>
                      <span className="relative w-[84px]">
                        <input
                          id="d-tax"
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          inputMode="decimal"
                          className={clsx(inputClass, "!h-[32px] pr-[26px] tabular-nums")}
                          value={form.tax_rate}
                          onChange={(e) => set({ tax_rate: e.target.value })}
                          placeholder="0"
                          autoFocus={!toNumber(form.tax_rate)}
                        />
                        <span className="pointer-events-none absolute right-[10px] top-1/2 -translate-y-1/2 text-[13px] text-night-400">%</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => set({ showTax: false, tax_rate: "" })}
                        className={clsx("grid h-[28px] w-[28px] place-items-center rounded-[8px] text-night-400 hover:text-night-50", focusRing)}
                      >
                        <X className="h-[14px] w-[14px]" aria-hidden="true" />
                        <span className="sr-only">Remove tax</span>
                      </button>
                    </dt>
                    <dd className="tabular-nums text-night-50">{formatMoney(totals.tax)}</dd>
                  </div>
                </>
              )}
              <div className="flex items-baseline justify-between gap-[12px]">
                <dt className="font-medium text-night-50">Total</dt>
                <dd className="text-[18px] font-semibold tabular-nums tracking-[-0.02em] text-night-50">{formatMoney(totals.total)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="How they can pay" description="The details shown on the invoice. Set them up once in Settings.">
            {loadingProviders ? (
              <div className="h-[48px] rounded-[12px] bg-white/[0.04] motion-safe:animate-pulse" />
            ) : activeProviders.length === 0 ? (
              <div className="flex flex-col gap-[12px] rounded-[14px] border border-dashed border-white/[0.1] p-[16px] sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13.5px] leading-[20px] text-night-300">
                  Add your MoMo number or bank account so clients know where to send money.
                </p>
                <Link
                  to="/settings/payments"
                  className={clsx(
                    "inline-flex h-[32px] shrink-0 items-center gap-[6px] self-start rounded-full border border-white/[0.1] px-[12px] text-[13px] font-medium text-night-50 hover:border-white/25 sm:self-auto",
                    focusRing,
                  )}
                >
                  <Settings2 className="h-[14px] w-[14px]" aria-hidden="true" />
                  Set up payments
                </Link>
              </div>
            ) : (
              <ul className="space-y-[8px]">
                {activeProviders.map((p) => {
                  const on = form.providers.includes(p.id);
                  return (
                    <li key={p.id}>
                      <label
                        className={clsx(
                          "flex cursor-pointer items-center gap-[12px] rounded-[12px] border px-[14px] py-[11px] transition-colors",
                          on ? "border-white/[0.12] bg-white/[0.03]" : "border-white/[0.06] hover:border-white/[0.12]",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            set({ providers: on ? form.providers.filter((id) => id !== p.id) : [...form.providers, p.id] })
                          }
                          className="h-[16px] w-[16px] rounded-[4px] border-white/20 bg-night-900 text-accent focus:ring-accent/40 focus:ring-offset-night-800"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] text-night-50">{p.display_name}</span>
                          <span className="block truncate text-[12.5px] text-night-400">{PROVIDER_LABEL[p.provider_type] || p.provider_type}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Note to client">
            <label htmlFor="d-note" className="sr-only">
              Note to client
            </label>
            <textarea
              id="d-note"
              rows={3}
              className={clsx(textareaClass, "!resize-none")}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Thanks for the work together. Payment within 14 days, please."
            />
          </Panel>
        </div>

        <div className={clsx("min-w-0", view === "edit" && "hidden xl:block")}>{preview}</div>
      </div>

      {dirty && (
        <div className="sticky bottom-[16px] z-20 mt-[20px] flex justify-center">
          <div
            role="status"
            className="flex items-center gap-[12px] rounded-full border border-white/[0.1] bg-night-950/95 py-[6px] pl-[18px] pr-[6px] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] backdrop-blur"
          >
            <span className="text-[13.5px] text-night-300">Unsaved changes</span>
            <Button size="sm" variant="ghost" onClick={() => setForm(baseline)} disabled={update.isPending}>
              Discard
            </Button>
            <Button size="sm" variant="primary" onClick={() => save()} disabled={update.isPending}>
              {update.isPending && <Spinner />}
              Save draft
            </Button>
          </div>
        </div>
      )}

      <AddTimeModal open={addingTime} onClose={() => setAddingTime(false)} invoice={invoice} />
    </>
  );
}
