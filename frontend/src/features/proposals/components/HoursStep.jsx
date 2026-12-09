import { useState } from "react";
import { Pencil } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useStepMutation } from "../hooks/useProposals";
import { aiErrorText, proposalsApi } from "../api/proposals.api";
import { LEVEL, confidenceText, staleBecause } from "../proposalLook";
import { AskForChanges, NextButton, StaleNote, StepFooter } from "./StepParts";
import { Button, Eyebrow, Panel, Pill, Spinner, inputClass, toNumber } from "@/components/app";

const PHASES = [
  ["planning", "Planning"],
  ["uiux", "Design"],
  ["frontend", "Front end"],
  ["backend", "Back end"],
  ["testing", "Testing"],
  ["deployment", "Launch"],
  ["buffer", "Buffer"],
];
const riskTone = { low: "neutral", medium: "warning", high: "danger" };
const hoursText = (h) => `${Math.round(toNumber(h) * 10) / 10} h`;

function Lines({ items }) {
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

export default function HoursStep({ id, state, make, onGo }) {
  const scope = state.scope;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const save = useStepMutation(id, "scope", (next) => proposalsApi.saveHours(id, next));
  const stale = staleBecause(state, "hours");

  const features = (editing ? draft.feature_breakdown : scope.feature_breakdown) || [];
  const phases = scope.phase_breakdown || {};
  const phaseMax = Math.max(1, ...PHASES.map(([k]) => toNumber(phases[k])));
  const total = editing ? draft.estimated_total_hours : scope.estimated_total_hours;

  const startEdit = () => {
    setDraft(JSON.parse(JSON.stringify(scope)));
    setEditing(true);
  };
  const setHours = (i, value) =>
    setDraft((d) => {
      const next = {
        ...d,
        feature_breakdown: d.feature_breakdown.map((f, j) => (j === i ? { ...f, estimated_hours: value } : f)),
      };
      // The total moves with the parts, keeping whatever wasn't split out.
      const before = d.feature_breakdown.reduce((s, f) => s + toNumber(f.estimated_hours), 0);
      const after = next.feature_breakdown.reduce((s, f) => s + toNumber(f.estimated_hours), 0);
      next.estimated_total_hours = Math.max(0, Math.round((toNumber(d.estimated_total_hours) + after - before) * 10) / 10);
      return next;
    });
  const commit = () =>
    save.mutate(
      {
        ...draft,
        estimated_total_hours: toNumber(draft.estimated_total_hours),
        feature_breakdown: draft.feature_breakdown.map((f) => ({ ...f, estimated_hours: toNumber(f.estimated_hours) })),
      },
      {
        onSuccess: () => {
          toast.success("Hours saved");
          setEditing(false);
        },
        onError: (err) => toast.error(aiErrorText(err, "Couldn't save the hours")),
      },
    );

  return (
    <div>
      <StaleNote
        because={stale}
        busy={make.hours.isPending}
        redoLabel="Estimate again"
        onRedo={() => make.hours.mutate(undefined, { onError: (err) => toast.error(aiErrorText(err)) })}
      />

      <div className="grid gap-[16px] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-[16px]">
          <Panel
            title={
              <span className="flex items-baseline gap-[10px]">
                <span className="text-[34px] font-semibold leading-none tracking-[-0.035em] tabular-nums">
                  {Math.round(toNumber(total) * 10) / 10}
                </span>
                <span className="text-[15px] font-medium text-night-400">hours in all</span>
              </span>
            }
            action={
              editing ? (
                <div className="flex gap-[6px]">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" variant="primary" onClick={commit} disabled={save.isPending}>
                    {save.isPending && <Spinner />}
                    Save hours
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="secondary" onClick={startEdit}>
                  <Pencil className="h-[13px] w-[13px]" aria-hidden="true" />
                  Adjust hours
                </Button>
              )
            }
          >
            <p className="-mt-[6px] text-[13.5px] text-night-400">
              Confidence: <span className="text-night-50">{confidenceText(scope.delivery_confidence)}</span>
              {scope.recommended_team?.length > 0 && <> · {scope.recommended_team.join(", ")}</>}
            </p>

            <table className="mt-[18px] w-full table-fixed text-left">
              <thead>
                <tr className="text-[12px] text-night-400">
                  <th scope="col" className="pb-[8px] font-medium">
                    Part of the work
                  </th>
                  <th scope="col" className="hidden w-[90px] pb-[8px] font-medium sm:table-cell">
                    Risk
                  </th>
                  <th scope="col" className="w-[96px] pb-[8px] text-right font-medium">
                    Hours
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fg/[0.05]">
                {features.map((f, i) => (
                  <tr key={i}>
                    <td className="py-[10px] pr-[12px]">
                      <p className="truncate text-[14px] font-medium text-night-50">{f.feature_name}</p>
                      {f.implementation_notes && (
                        <p className="mt-[2px] text-[12.5px] text-night-400">{f.implementation_notes}</p>
                      )}
                    </td>
                    <td className="hidden py-[10px] sm:table-cell">
                      <Pill tone={riskTone[f.risk_level] || "neutral"}>{LEVEL[f.risk_level] || f.risk_level}</Pill>
                    </td>
                    <td className="py-[10px] text-right">
                      {editing ? (
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          aria-label={`Hours for ${f.feature_name}`}
                          value={f.estimated_hours}
                          onChange={(e) => setHours(i, e.target.value)}
                          className={clsx(inputClass, "h-[34px] text-right tabular-nums")}
                        />
                      ) : (
                        <span className="text-[14px] tabular-nums text-night-50">{hoursText(f.estimated_hours)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {editing && (
              <label className="mt-[14px] flex items-center justify-between gap-[12px] border-t border-fg/[0.06] pt-[14px] text-[13.5px] text-night-300">
                Total, including planning, testing and buffer
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={draft.estimated_total_hours}
                  onChange={(e) => setDraft((d) => ({ ...d, estimated_total_hours: e.target.value }))}
                  className={clsx(inputClass, "h-[34px] w-[96px] text-right tabular-nums")}
                />
              </label>
            )}
          </Panel>

          <Panel title="By stage" description="How the hours split across the job">
            <ul className="space-y-[12px]">
              {PHASES.filter(([k]) => toNumber(phases[k]) > 0).map(([k, label]) => (
                <li key={k} className="grid grid-cols-[96px_minmax(0,1fr)_56px] items-center gap-[12px] text-[13px]">
                  <span className="text-night-300">{label}</span>
                  <span className="h-[6px] overflow-hidden rounded-full bg-fg/[0.05]">
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${(toNumber(phases[k]) / phaseMax) * 100}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-night-50">{hoursText(phases[k])}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-[16px]">
          {scope.dependencies?.length > 0 && (
            <Panel title="You'll need from the client">
              <Lines items={scope.dependencies} />
            </Panel>
          )}
          {scope.technical_risks?.length > 0 && (
            <Panel title="What could slow it down">
              <Lines items={scope.technical_risks} />
            </Panel>
          )}
          {scope.assumptions?.length > 0 && (
            <Panel title="Assumed">
              <Lines items={scope.assumptions} />
            </Panel>
          )}
          {!scope.dependencies?.length && !scope.technical_risks?.length && !scope.assumptions?.length && (
            <Panel title="Notes">
              <Eyebrow>Nothing flagged</Eyebrow>
            </Panel>
          )}
        </div>
      </div>

      <div className="mt-[16px]">
        <AskForChanges
          placeholder="e.g. The design is already done, so take that out"
          busy={make.hours.isPending}
          error={make.hours.error}
          onSubmit={(note, opts) =>
            make.hours.mutate(note, {
              ...opts,
              onSuccess: () => {
                opts.onSuccess();
                toast.success("Hours estimated again");
              },
            })
          }
        />
      </div>

      <StepFooter backTo="brief" onGo={onGo} next={<NextButton nextId="price" state={state} make={make.price} onGo={onGo} />} />
    </div>
  );
}
