import { useState } from "react";
import { EyeOff, Pencil } from "lucide-react";
import toast from "react-hot-toast";

import { useStepMutation } from "../hooks/useProposals";
import { aiErrorText, proposalsApi } from "../api/proposals.api";
import { amountText, staleBecause } from "../proposalLook";
import { AskForChanges, NextButton, StaleNote, StepFooter } from "./StepParts";
import { Button, Field, Modal, MoneyInput, Panel, Spinner, inputClass, toNumber } from "@/components/app";

const SCHEDULE = [
  ["deposit", "To start"],
  ["milestone_1", "First milestone"],
  ["milestone_2", "Second milestone"],
  ["final_payment", "At the end"],
];

const round = (n) => Math.round(toNumber(n) * 100) / 100;

// The numbers behind the price, as a form. The suggested price follows the
// rate, hours and buffer; the price itself is whatever you settle on.
function PriceEditor({ open, onClose, pricing, onSave, saving }) {
  const [form, setForm] = useState(() => ({
    hourly_rate: pricing.hourly_rate,
    estimated_hours: pricing.estimated_hours,
    revision_buffer_percentage: pricing.revision_buffer_percentage,
    final_price: pricing.final_price,
    negotiation_floor: pricing.negotiation_floor,
    schedule: { ...pricing.payment_schedule },
  }));
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const suggested = round(
    toNumber(form.hourly_rate) *
      toNumber(form.estimated_hours) *
      toNumber(pricing.complexity_multiplier || 1) *
      toNumber(pricing.urgency_multiplier || 1) *
      (1 + toNumber(form.revision_buffer_percentage) / 100),
  );

  const submit = (e) => {
    e.preventDefault();
    if (!(toNumber(form.final_price) > 0)) return toast.error("Enter the price you'll quote");
    onSave({
      ...pricing,
      hourly_rate: round(form.hourly_rate),
      estimated_hours: round(form.estimated_hours),
      base_cost: round(toNumber(form.hourly_rate) * toNumber(form.estimated_hours)),
      revision_buffer_percentage: round(form.revision_buffer_percentage),
      final_price: round(form.final_price),
      negotiation_floor: round(form.negotiation_floor),
      payment_schedule: form.schedule,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Pencil}
      size="lg"
      title="Change the price"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="price-form" disabled={saving}>
            {saving && <Spinner />}
            Save price
          </Button>
        </>
      }
    >
      <form id="price-form" onSubmit={submit} className="space-y-[16px]">
        <div className="grid gap-[10px] sm:grid-cols-3">
          <Field label="Your hourly rate" htmlFor="pe-rate">
            <MoneyInput id="pe-rate" value={form.hourly_rate} onChange={set("hourly_rate")} />
          </Field>
          <Field label="Hours" htmlFor="pe-hours">
            <input
              id="pe-hours"
              type="number"
              min="0"
              step="0.5"
              value={form.estimated_hours}
              onChange={set("estimated_hours")}
              className={inputClass}
            />
          </Field>
          <Field label="Buffer for changes (%)" htmlFor="pe-buffer">
            <input
              id="pe-buffer"
              type="number"
              min="0"
              max="100"
              value={form.revision_buffer_percentage}
              onChange={set("revision_buffer_percentage")}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="grid gap-[10px] sm:grid-cols-2">
          <Field
            label="Price you'll quote"
            htmlFor="pe-price"
            hint={
              suggested > 0 && round(form.final_price) !== suggested ? (
                <button
                  type="button"
                  className="text-accent hover:underline"
                  onClick={() => setForm((f) => ({ ...f, final_price: suggested }))}
                >
                  Use {amountText(suggested, pricing.currency)} (rate × hours + buffer)
                </button>
              ) : null
            }
          >
            <MoneyInput id="pe-price" value={form.final_price} onChange={set("final_price")} />
          </Field>
          <Field label="Lowest you'd accept" htmlFor="pe-floor" hint="Only you see this.">
            <MoneyInput id="pe-floor" value={form.negotiation_floor} onChange={set("negotiation_floor")} />
          </Field>
        </div>
        <div>
          <p className="mb-[8px] text-[13px] font-medium text-night-300">How they pay</p>
          <div className="space-y-[8px]">
            {SCHEDULE.map(([key, label]) => (
              <label key={key} className="grid gap-[6px] sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center">
                <span className="text-[13px] text-night-400">{label}</span>
                <input
                  value={form.schedule[key] || ""}
                  onChange={(e) => setForm((f) => ({ ...f, schedule: { ...f.schedule, [key]: e.target.value } }))}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function PriceStep({ id, state, make, onGo }) {
  const pricing = state.pricing;
  const [editing, setEditing] = useState(false);
  const save = useStepMutation(id, "pricing", (next) => proposalsApi.savePrice(id, next));
  const stale = staleBecause(state, "price");
  const money = (v) => amountText(v, pricing.currency);
  const budget = state.extraction?.budget;

  return (
    <div>
      <StaleNote
        because={stale}
        busy={make.price.isPending}
        redoLabel="Price again"
        onRedo={() => make.price.mutate(undefined, { onError: (err) => toast.error(aiErrorText(err)) })}
      />

      <div className="grid gap-[16px] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-[16px]">
          <Panel
            action={
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil className="h-[13px] w-[13px]" aria-hidden="true" />
                Change
              </Button>
            }
            title={<span className="text-[13px] font-normal text-night-300">Fixed price</span>}
          >
            <p className="-mt-[8px] text-[44px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-night-50">
              {money(pricing.final_price)}
            </p>
            <p className="mt-[12px] text-[14px] leading-[21px] text-night-300">
              {Math.round(toNumber(pricing.estimated_hours))} hours at {money(pricing.hourly_rate)} an hour
              {toNumber(pricing.revision_buffer_percentage) > 0 &&
                `, plus ${toNumber(pricing.revision_buffer_percentage)}% for changes`}
              .{budget ? ` Their budget: ${amountText(budget, state.extraction?.currency)}.` : ""}
            </p>

            <div className="mt-[18px] flex items-start gap-[10px] rounded-[14px] bg-fg/[0.04] px-[14px] py-[12px]">
              <EyeOff className="mt-[2px] h-[15px] w-[15px] shrink-0 text-night-400" aria-hidden="true" />
              <p className="text-[13.5px] leading-[19px] text-night-300">
                If they push back, don't go below{" "}
                <span className="font-medium text-night-50">{money(pricing.negotiation_floor)}</span>.
                <span className="text-night-400"> Only you see this.</span>
              </p>
            </div>
          </Panel>

          <Panel title="How they pay">
            <ol className="divide-y divide-fg/[0.05]">
              {SCHEDULE.map(([key, label], i) => (
                <li key={key} className="flex gap-[14px] py-[12px] first:pt-0 last:pb-0">
                  <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-fg/[0.05] font-brand-mono text-[12px] text-night-300">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] text-night-400">{label}</span>
                    <span className="block text-[14px] text-night-50">{pricing.payment_schedule?.[key]}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-[16px]">
          <Panel title="Why this price">
            {pricing.pricing_strategy && <p className="text-[13.5px] font-medium text-night-50">{pricing.pricing_strategy}</p>}
            <p className="mt-[6px] text-[13.5px] leading-[21px] text-night-300">{pricing.pricing_reasoning}</p>
          </Panel>
        </div>
      </div>

      <div className="mt-[16px]">
        <AskForChanges
          placeholder="e.g. My rate is GH₵ 150 an hour, and I want a 50% deposit"
          busy={make.price.isPending}
          error={make.price.error}
          onSubmit={(note, opts) =>
            make.price.mutate(note, {
              ...opts,
              onSuccess: () => {
                opts.onSuccess();
                toast.success("Priced again");
              },
            })
          }
        />
      </div>

      <StepFooter
        backTo="hours"
        onGo={onGo}
        next={<NextButton nextId="proposal" state={state} make={make.proposal} onGo={onGo} />}
      />

      {editing && (
        <PriceEditor
          open
          pricing={pricing}
          saving={save.isPending}
          onClose={() => setEditing(false)}
          onSave={(next) =>
            save.mutate(next, {
              onSuccess: () => {
                toast.success("Price saved");
                setEditing(false);
              },
              onError: (err) => toast.error(aiErrorText(err, "Couldn't save the price")),
            })
          }
        />
      )}
    </div>
  );
}
