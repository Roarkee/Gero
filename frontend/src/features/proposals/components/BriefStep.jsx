import { useState } from "react";
import { ChevronDown, CircleHelp, Lightbulb, Pencil, Plus, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useStepMutation } from "../hooks/useProposals";
import { proposalsApi } from "../api/proposals.api";
import { LEVEL, amountText } from "../proposalLook";
import { AskForChanges, NextButton, StepFooter } from "./StepParts";
import { aiErrorText } from "../api/proposals.api";
import {
  Button,
  Eyebrow,
  Field,
  Modal,
  MoneyInput,
  Panel,
  Pill,
  Select,
  Spinner,
  focusRing,
  inputClass,
  plural,
  textareaClass,
  toNumber,
} from "@/components/app";

const complexityTone = { low: "neutral", medium: "accent", high: "warning" };

function Facts({ spec }) {
  const client = spec.client || {};
  const rows = [
    ["Client", [client.company, client.name !== client.company ? client.name : null].filter(Boolean).join(" · ") || "Not given"],
    ["Email", client.email || "Not given"],
    ["Timeline", spec.timeline_weeks ? plural(spec.timeline_weeks, "week") : "Not given"],
    ["Budget", spec.budget ? amountText(spec.budget, spec.currency) : "Not given"],
    ["How urgent", LEVEL[spec.urgency] || "Not given"],
  ];
  return (
    <dl className="divide-y divide-fg/[0.05]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-[16px] py-[10px] first:pt-0 last:pb-0">
          <dt className="shrink-0 text-[13px] text-night-400">{label}</dt>
          <dd
            className={clsx(
              "min-w-0 truncate text-right text-[13.5px]",
              value === "Not given" ? "text-night-400" : "text-night-50",
            )}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function List({ items }) {
  return (
    <ul className="space-y-[6px]">
      {items.map((item, i) => (
        <li key={i} className="flex gap-[10px] text-[13.5px] leading-[20px] text-night-300">
          <span aria-hidden="true" className="mt-[8px] h-[4px] w-[4px] shrink-0 rounded-full bg-night-400" />
          {item}
        </li>
      ))}
    </ul>
  );
}

// The details read from the brief, as a form. Only the parts people change;
// everything else is kept as it was.
function BriefEditor({ open, onClose, spec, onSave, saving }) {
  const [form, setForm] = useState(() => ({
    project_type: spec.project_type || "",
    company: spec.client?.company || "",
    name: spec.client?.name || "",
    email: spec.client?.email || "",
    timeline_weeks: spec.timeline_weeks || "",
    budget: spec.budget || "",
    urgency: spec.urgency || "medium",
    features: (spec.features || []).map((f) => ({ ...f })),
  }));
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setFeature = (i, key, value) =>
    setForm((f) => ({ ...f, features: f.features.map((x, j) => (j === i ? { ...x, [key]: value } : x)) }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.project_type.trim()) return toast.error("Say what kind of project it is");
    const features = form.features.filter((f) => f.name.trim());
    onSave({
      ...spec,
      project_type: form.project_type.trim(),
      client: {
        ...(spec.client || {}),
        company: form.company.trim() || null,
        name: form.name.trim() || null,
        email: form.email.trim() || null,
      },
      timeline_weeks: form.timeline_weeks ? Math.max(1, Math.round(toNumber(form.timeline_weeks))) : null,
      budget: form.budget !== "" ? toNumber(form.budget) : null,
      currency: form.budget !== "" ? spec.currency || "GHS" : spec.currency,
      urgency: form.urgency,
      features: features.map((f) => ({
        ...f,
        name: f.name.trim(),
        description: (f.description || "").trim() || null,
        ai_complexity: f.ai_complexity || "medium",
        dependencies: f.dependencies || [],
        assumptions: f.assumptions || [],
      })),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Pencil}
      size="lg"
      title="Edit the brief"
      description="Fix anything Gero got wrong. The next steps use these details."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="brief-form" disabled={saving}>
            {saving && <Spinner />}
            Save
          </Button>
        </>
      }
    >
      <form id="brief-form" onSubmit={submit} className="space-y-[16px]">
        <Field label="What kind of project" htmlFor="bf-type">
          <input id="bf-type" value={form.project_type} onChange={set("project_type")} className={inputClass} maxLength={120} />
        </Field>
        <div className="grid gap-[10px] sm:grid-cols-3">
          <Field label="Business" htmlFor="bf-company">
            <input id="bf-company" value={form.company} onChange={set("company")} className={inputClass} />
          </Field>
          <Field label="Contact" htmlFor="bf-name">
            <input id="bf-name" value={form.name} onChange={set("name")} className={inputClass} />
          </Field>
          <Field label="Email" htmlFor="bf-email">
            <input id="bf-email" type="email" value={form.email} onChange={set("email")} className={inputClass} />
          </Field>
        </div>
        <div className="grid gap-[10px] sm:grid-cols-3">
          <Field label="Timeline (weeks)" htmlFor="bf-weeks">
            <input
              id="bf-weeks"
              type="number"
              min="1"
              value={form.timeline_weeks}
              onChange={set("timeline_weeks")}
              className={inputClass}
            />
          </Field>
          <Field label="Their budget" htmlFor="bf-budget">
            <MoneyInput id="bf-budget" value={form.budget} onChange={set("budget")} />
          </Field>
          <Field label="How urgent" htmlFor="bf-urgency">
            <Select id="bf-urgency" value={form.urgency} onChange={set("urgency")}>
              {["low", "medium", "high", "critical"].map((v) => (
                <option key={v} value={v}>
                  {LEVEL[v]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <p className="mb-[8px] text-[13px] font-medium text-night-300">What they want built</p>
          <ul className="space-y-[8px]">
            {form.features.map((f, i) => (
              <li key={i} className="rounded-[12px] border border-fg/[0.08] p-[10px]">
                <div className="flex gap-[8px]">
                  <input
                    aria-label={`Feature ${i + 1} name`}
                    value={f.name}
                    onChange={(e) => setFeature(i, "name", e.target.value)}
                    placeholder="Feature"
                    className={clsx(inputClass, "font-medium")}
                  />
                  <Select
                    aria-label={`Feature ${i + 1} difficulty`}
                    value={f.ai_complexity || "medium"}
                    onChange={(e) => setFeature(i, "ai_complexity", e.target.value)}
                    className="w-[130px] shrink-0"
                  >
                    <option value="low">Simple</option>
                    <option value="medium">Medium</option>
                    <option value="high">Hard</option>
                  </Select>
                  <Button
                    size="icon"
                    variant="danger-ghost"
                    onClick={() => setForm((x) => ({ ...x, features: x.features.filter((_, j) => j !== i) }))}
                    title="Remove"
                  >
                    <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
                    <span className="sr-only">Remove {f.name}</span>
                  </Button>
                </div>
                <textarea
                  aria-label={`Feature ${i + 1} details`}
                  rows={2}
                  value={f.description || ""}
                  onChange={(e) => setFeature(i, "description", e.target.value)}
                  placeholder="Details"
                  className={clsx(textareaClass, "mt-[8px]")}
                />
              </li>
            ))}
          </ul>
          <Button
            size="sm"
            variant="secondary"
            className="mt-[10px]"
            onClick={() =>
              setForm((x) => ({ ...x, features: [...x.features, { name: "", description: "", ai_complexity: "medium" }] }))
            }
          >
            <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
            Add a feature
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function BriefStep({ id, state, make, onGo }) {
  const spec = state.extraction;
  const [editing, setEditing] = useState(false);
  const [showBrief, setShowBrief] = useState(false);
  const save = useStepMutation(id, "extraction", (next) => proposalsApi.saveBrief(id, next));
  const meta = spec.metadata || {};
  const toAsk = meta.missing_information || [];
  const assumed = meta.assumptions_made || [];

  return (
    <div>
      <div className="grid gap-[16px] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-[16px]">
          <Panel
            title={spec.project_type}
            description={spec.industry}
            action={
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                <Pencil className="h-[13px] w-[13px]" aria-hidden="true" />
                Edit
              </Button>
            }
          >
            <Eyebrow>What they want built</Eyebrow>
            <ul className="mt-[10px] divide-y divide-fg/[0.05]">
              {(spec.features || []).map((f, i) => (
                <li key={i} className="flex items-start justify-between gap-[16px] py-[12px] first:pt-[4px]">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-night-50">{f.name}</p>
                    {f.description && <p className="mt-[2px] text-[13px] leading-[19px] text-night-400">{f.description}</p>}
                  </div>
                  <Pill tone={complexityTone[f.ai_complexity] || "neutral"}>
                    {{ low: "Simple", medium: "Medium", high: "Hard" }[f.ai_complexity] || "Medium"}
                  </Pill>
                </li>
              ))}
            </ul>

            {spec.deliverables?.length > 0 && (
              <div className="mt-[18px]">
                <Eyebrow>What you'll hand over</Eyebrow>
                <div className="mt-[10px]">
                  <List items={spec.deliverables} />
                </div>
              </div>
            )}

            {(spec.platforms?.length > 0 || spec.integrations?.length > 0) && (
              <div className="mt-[18px] flex flex-wrap gap-[6px]">
                {[...(spec.platforms || []), ...(spec.integrations || [])].map((t) => (
                  <Pill key={t}>{t}</Pill>
                ))}
              </div>
            )}
          </Panel>

          <section className="rounded-[20px] border border-fg/[0.06] bg-night-800">
            <button
              type="button"
              aria-expanded={showBrief}
              onClick={() => setShowBrief((s) => !s)}
              className={clsx(
                "flex w-full items-center justify-between gap-[12px] rounded-[20px] px-[20px] py-[16px] text-left sm:px-[24px]",
                focusRing,
              )}
            >
              <span>
                <span className="block text-[14.5px] font-medium text-night-50">What they sent</span>
                <span className="block text-[12.5px] text-night-400">The client's message, as Gero read it</span>
              </span>
              <ChevronDown
                className={clsx("h-[16px] w-[16px] text-night-400 transition-transform", showBrief && "rotate-180")}
                aria-hidden="true"
              />
            </button>
            {showBrief && (
              <p className="whitespace-pre-line border-t border-fg/[0.05] px-[20px] py-[16px] text-[13.5px] leading-[21px] text-night-300 sm:px-[24px]">
                {state.raw_input}
              </p>
            )}
          </section>
        </div>

        <div className="space-y-[16px]">
          <Panel title="At a glance">
            <Facts spec={spec} />
          </Panel>
          {toAsk.length > 0 && (
            <Panel
              title={
                <span className="flex items-center gap-[8px]">
                  <CircleHelp className="h-[16px] w-[16px] text-accent" aria-hidden="true" />
                  Ask the client
                </span>
              }
              description="The brief doesn't say. Worth checking before you send a price."
            >
              <List items={toAsk} />
            </Panel>
          )}
          {assumed.length > 0 && (
            <Panel
              title={
                <span className="flex items-center gap-[8px]">
                  <Lightbulb className="h-[16px] w-[16px] text-night-300" aria-hidden="true" />
                  Gero assumed
                </span>
              }
            >
              <List items={assumed} />
            </Panel>
          )}
        </div>
      </div>

      <div className="mt-[16px]">
        <AskForChanges
          label="Read it again with a note"
          placeholder="e.g. They also want a blog, and the budget is GH₵ 15,000"
          busy={make.brief.isPending}
          error={make.brief.error}
          onSubmit={(note, opts) =>
            make.brief.mutate(note, {
              ...opts,
              onSuccess: () => {
                opts.onSuccess();
                toast.success("Brief read again");
              },
            })
          }
        />
      </div>

      <StepFooter onGo={onGo} next={<NextButton nextId="hours" state={state} make={make.hours} onGo={onGo} />} />

      {editing && (
        <BriefEditor
          open
          spec={spec}
          saving={save.isPending}
          onClose={() => setEditing(false)}
          onSave={(next) =>
            save.mutate(next, {
              onSuccess: () => {
                toast.success("Brief saved");
                setEditing(false);
              },
              onError: (err) => toast.error(aiErrorText(err, "Couldn't save the brief")),
            })
          }
        />
      )}
    </div>
  );
}
