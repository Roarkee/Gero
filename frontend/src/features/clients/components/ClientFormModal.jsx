import { useEffect, useState } from "react";
import { UserPlus, UserRoundPen } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useCreateClient, useUpdateClient } from "../hooks/useClients";
import { GROUPS, STAGES } from "../clientLook";
import { Button, Field, Modal, MoneyInput, Select, Spinner, inputClass, textareaClass } from "@/components/app";

const SOURCES = [
  { value: "referral", label: "Referral" },
  { value: "website", label: "Your website" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "twitter", label: "Twitter / X" },
  { value: "tiktok", label: "TikTok" },
  { value: "cold_outreach", label: "You reached out" },
];

// Limits from the Client model, so the form stops before the server says no.
const NOTE_MAX = 200;

const EMPTY = {
  name: "",
  email: "",
  company_name: "",
  phone_number: "",
  website: "",
  status: "lead",
  source: "",
  client_priority: "normal",
  default_hourly_rate: "",
  min_budget: "",
  max_budget: "",
  note: "",
};

const fromClient = (client) =>
  Object.fromEntries(Object.keys(EMPTY).map((key) => [key, client?.[key] ?? EMPTY[key]]));

// First error message per field from a DRF 400.
function fieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== "object") return {};
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
}

export default function ClientFormModal({ open, onClose, client = null, onCreated }) {
  const editing = !!client;
  const createClient = useCreateClient();
  const updateClient = useUpdateClient();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  // Fill the form when it opens (not on every refetch, which would wipe typing).
  useEffect(() => {
    if (open) {
      setForm(client ? fromClient(client) : EMPTY);
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client?.id]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const saving = createClient.isPending || updateClient.isPending;

  const submit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      company_name: form.company_name.trim() || null,
      phone_number: form.phone_number.trim() || null,
      website: form.website.trim() || null,
      source: form.source || null,
      note: form.note.trim() || null,
      default_hourly_rate: form.default_hourly_rate === "" ? null : form.default_hourly_rate,
      min_budget: form.min_budget === "" ? null : form.min_budget,
      max_budget: form.max_budget === "" ? null : form.max_budget,
    };
    const local = {};
    if (!payload.name) local.name = "Give them a name.";
    if (!payload.email) local.email = "An email is needed for invoices and the client portal.";
    if (payload.min_budget && payload.max_budget && Number(payload.min_budget) > Number(payload.max_budget))
      local.max_budget = "The top of the range is below the bottom.";
    if (Object.keys(local).length) return setErrors(local);

    try {
      if (editing) {
        await updateClient.mutateAsync({ id: client.id, ...payload });
        toast.success("Saved");
      } else {
        const created = await createClient.mutateAsync(payload);
        toast.success(`${payload.name} added`);
        onCreated?.(created);
      }
      onClose();
    } catch (error) {
      const found = fieldErrors(error);
      setErrors(found);
      if (!Object.keys(found).length) toast.error(editing ? "Couldn't save the changes" : "Couldn't add the client");
    }
  };

  const error = (key) =>
    errors[key] && (
      <p role="alert" className="mt-[6px] text-[12.5px] text-[#fca5a5]">
        {errors[key]}
      </p>
    );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={editing ? UserRoundPen : UserPlus}
      title={editing ? `Edit ${client.name}` : "New client"}
      description={editing ? null : "Someone you work for, or might. Leads count too."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="client-form" disabled={saving}>
            {saving && <Spinner />}
            {editing ? "Save changes" : "Add client"}
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={submit} noValidate className="space-y-[22px]">
        <div className="grid gap-[14px] sm:grid-cols-2">
          <Field label="Name" htmlFor="client-name">
            <input
              id="client-name"
              value={form.name}
              onChange={set("name")}
              maxLength={150}
              autoFocus={!editing}
              placeholder="Person or business"
              aria-invalid={!!errors.name}
              className={inputClass}
            />
            {error("name")}
          </Field>
          <Field label="Email" htmlFor="client-email">
            <input
              id="client-email"
              type="email"
              value={form.email}
              onChange={set("email")}
              placeholder="name@company.com"
              aria-invalid={!!errors.email}
              className={inputClass}
            />
            {error("email")}
          </Field>
          <Field label="Company" htmlFor="client-company" hint={!form.company_name ? "Leave empty if it's the same as the name." : null}>
            <input id="client-company" value={form.company_name} onChange={set("company_name")} maxLength={100} className={inputClass} />
            {error("company_name")}
          </Field>
          <Field label="Phone" htmlFor="client-phone">
            <input
              id="client-phone"
              type="tel"
              value={form.phone_number}
              onChange={set("phone_number")}
              maxLength={15}
              placeholder="024 000 0000"
              className={inputClass}
            />
            {error("phone_number")}
          </Field>
          <Field label="Website" htmlFor="client-website" className="sm:col-span-2">
            <input
              id="client-website"
              inputMode="url"
              value={form.website}
              onChange={set("website")}
              maxLength={200}
              placeholder="company.com"
              className={inputClass}
            />
            {error("website")}
          </Field>
        </div>

        <div className="grid gap-[14px] border-t border-white/[0.06] pt-[20px] sm:grid-cols-2">
          <Field label="Stage" htmlFor="client-stage">
            <Select id="client-stage" value={form.status} onChange={set("status")}>
              {GROUPS.map((group) => (
                <optgroup key={group.id} label={group.label}>
                  {STAGES.filter((s) => s.group === group.id).map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="How they found you" htmlFor="client-source">
            <Select id="client-source" value={form.source || ""} onChange={set("source")}>
              <option value="">Not noted</option>
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Their budget" hint="What they said they can spend, if they did.">
            <div className="flex items-center gap-[8px]">
              <MoneyInput aria-label="Budget from" value={form.min_budget ?? ""} onChange={set("min_budget")} className="flex-1" />
              <span className="text-night-400" aria-hidden="true">
                –
              </span>
              <MoneyInput
                aria-label="Budget up to"
                value={form.max_budget ?? ""}
                onChange={set("max_budget")}
                aria-invalid={!!errors.max_budget}
                className="flex-1"
              />
            </div>
            {error("max_budget")}
            {error("min_budget")}
          </Field>
          <Field label="Your hourly rate for them" htmlFor="client-rate">
            <MoneyInput id="client-rate" value={form.default_hourly_rate ?? ""} onChange={set("default_hourly_rate")} />
            {error("default_hourly_rate")}
          </Field>
          <Field label="Priority" htmlFor="client-priority">
            <Select id="client-priority" value={form.client_priority || "normal"} onChange={set("client_priority")}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </Select>
          </Field>
        </div>

        <Field
          label="Note"
          htmlFor="client-note"
          hint={
            <span className="flex justify-between gap-[12px]">
              <span>Who to talk to, what they care about.</span>
              <span className={clsx("tabular-nums", form.note.length > NOTE_MAX - 20 && "text-night-50")}>
                {form.note.length}/{NOTE_MAX}
              </span>
            </span>
          }
        >
          <textarea
            id="client-note"
            rows={2}
            value={form.note || ""}
            onChange={set("note")}
            maxLength={NOTE_MAX}
            placeholder="Prefers WhatsApp. The owner signs off on spending."
            className={clsx(textareaClass, "!resize-none")}
          />
          {error("note")}
        </Field>
      </form>
    </Modal>
  );
}
