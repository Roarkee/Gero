import { useState } from "react";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Check, Plus, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useCreateLabel, useDeleteLabel, useLabels } from "../../../api/queries/useLabels";
import { Button, Spinner, focusRing, inputClass, menuPanelClass } from "@/components/app";

const PRESET_COLORS = ["#f87171", "#fb923c", "#fbbf24", "#a3e635", "#34d399", "#22d3ee", "#6199f6", "#818cf8", "#c084fc", "#f472b6"];

export function LabelChip({ label }) {
  return (
    <span className="inline-flex h-[24px] items-center gap-[6px] rounded-full bg-white/[0.06] px-[9px] text-[12px] font-medium text-night-300">
      <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: label.color || "#8a8a99" }} />
      {label.name}
    </span>
  );
}

// The labels on a task, and a picker to add, remove or make them.
// `selectedLabels` are label objects; `onChange` gets the new list of ids.
export default function LabelSelector({ projectId, selectedLabels = [], onChange }) {
  const { data: labels } = useLabels();
  const createLabel = useCreateLabel();
  const deleteLabel = useDeleteLabel();

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[6]);
  const [confirmId, setConfirmId] = useState(null);

  const projectLabels = (labels || []).filter((l) => l.project === projectId);
  const selectedIds = selectedLabels.map((l) => (typeof l === "object" ? l.id : l));

  const toggle = (label) =>
    onChange(selectedIds.includes(label.id) ? selectedIds.filter((id) => id !== label.id) : [...selectedIds, label.id]);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim() || createLabel.isPending) return;
    try {
      const label = await createLabel.mutateAsync({ name: name.trim(), color, project: projectId });
      onChange([...selectedIds, label.id]);
      setName("");
      setIsCreating(false);
    } catch {
      toast.error("Couldn't make the label");
    }
  };

  const remove = (label) => {
    if (confirmId !== label.id) return setConfirmId(label.id);
    deleteLabel.mutate(label.id, { onError: () => toast.error("Couldn't delete the label") });
    setConfirmId(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-[6px]">
      {selectedLabels.map((label) => (typeof label === "object" ? <LabelChip key={label.id} label={label} /> : null))}

      <Popover className="relative">
        <PopoverButton
          className={clsx(
            "inline-flex h-[24px] items-center gap-[4px] rounded-full border border-dashed border-white/[0.14] px-[9px] text-[12px] font-medium text-night-400 transition-colors hover:border-white/30 hover:text-night-50",
            focusRing,
          )}
        >
          <Plus className="h-[12px] w-[12px]" aria-hidden="true" />
          {selectedLabels.length ? "Edit" : "Add label"}
        </PopoverButton>

        <PopoverPanel
          anchor="bottom start"
          className={clsx(menuPanelClass, "mt-[6px] w-[260px] p-[8px]")}
        >
          {isCreating ? (
            <form onSubmit={create} className="space-y-[10px] p-[4px]">
              <input
                autoFocus
                aria-label="Label name"
                placeholder="e.g. Needs client sign-off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={clsx(inputClass, "h-[36px] text-[13.5px]")}
              />
              <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-[6px]">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={color === c}
                    aria-label={c}
                    onClick={() => setColor(c)}
                    className={clsx(
                      "grid h-[22px] w-[22px] place-items-center rounded-full",
                      color === c && "ring-2 ring-night-50 ring-offset-2 ring-offset-night-800",
                      focusRing,
                    )}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-[6px]">
                <Button size="sm" variant="ghost" onClick={() => setIsCreating(false)}>
                  Back
                </Button>
                <Button size="sm" variant="primary" type="submit" disabled={!name.trim() || createLabel.isPending}>
                  {createLabel.isPending && <Spinner className="h-[12px] w-[12px]" />}
                  Make label
                </Button>
              </div>
            </form>
          ) : (
            <>
              {projectLabels.length === 0 ? (
                <p className="px-[8px] py-[10px] text-[13px] text-night-400">No labels in this project yet.</p>
              ) : (
                <ul className="max-h-[220px] overflow-y-auto">
                  {projectLabels.map((label) => {
                    const on = selectedIds.includes(label.id);
                    return (
                      <li key={label.id} className="group flex items-center gap-[2px]">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => toggle(label)}
                          className={clsx(
                            "flex min-w-0 flex-1 items-center gap-[10px] rounded-[9px] px-[8px] py-[7px] text-left text-[13.5px] text-night-300 hover:bg-white/[0.06] hover:text-night-50",
                            focusRing,
                          )}
                        >
                          <span aria-hidden="true" className="h-[8px] w-[8px] shrink-0 rounded-full" style={{ background: label.color }} />
                          <span className="min-w-0 flex-1 truncate">{label.name}</span>
                          {on && <Check className="h-[14px] w-[14px] text-accent" aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(label)}
                          onBlur={() => setConfirmId(null)}
                          className={clsx(
                            "h-[30px] shrink-0 rounded-[8px] px-[8px] text-[12px] transition-[opacity,color] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
                            confirmId === label.id ? "text-[#fca5a5] opacity-100" : "text-night-400 opacity-0 hover:text-[#fca5a5]",
                            focusRing,
                          )}
                        >
                          {confirmId === label.id ? (
                            <>
                              Delete?
                              <span className="sr-only"> Press again to delete {label.name} from every task</span>
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-[13px] w-[13px]" aria-hidden="true" />
                              <span className="sr-only">Delete label {label.name}</span>
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className={clsx(
                  "mt-[4px] flex w-full items-center gap-[8px] rounded-[9px] border-t border-white/[0.06] px-[8px] py-[9px] text-[13px] font-medium text-night-300 hover:bg-white/[0.06] hover:text-night-50",
                  focusRing,
                )}
              >
                <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
                New label
              </button>
            </>
          )}
        </PopoverPanel>
      </Popover>
    </div>
  );
}
