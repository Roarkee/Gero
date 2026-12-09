import { useMemo, useState } from "react";
import { Combobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions } from "@headlessui/react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { clsx } from "clsx";

import { CategoryDot, SUGGESTED, nextSwatch } from "../expenseLook";
import { inputClass, menuPanelClass } from "@/components/app";

const same = (a, b) => {
  if (!a || !b) return a === b;
  if (a.id && b.id) return a.id === b.id;
  return a.name.toLowerCase() === b.name.toLowerCase();
};

function Heading({ children }) {
  return (
    <p
      role="presentation"
      className="px-[10px] pb-[4px] pt-[8px] font-brand-mono text-[11px] uppercase tracking-[0.08em] text-night-400"
    >
      {children}
    </p>
  );
}

function Option({ value, children }) {
  return (
    <ComboboxOption
      value={value}
      className={clsx(
        "group flex cursor-pointer items-center gap-[10px] rounded-[9px] px-[10px] py-[8px] text-[13.5px] text-night-300 data-[focus]:bg-fg/[0.06] data-[focus]:text-night-50",
      )}
    >
      {children}
      <Check className="invisible ml-auto h-[14px] w-[14px] text-accent group-data-[selected]:visible" aria-hidden="true" />
    </ComboboxOption>
  );
}

// Pick one of your categories, start from a common one, or type a new name.
// A category that doesn't exist yet comes back as { name, color, isNew } and is
// created when the form is saved.
export default function CategoryPicker({ id, categories, value, onChange, invalid }) {
  const [query, setQuery] = useState("");

  const { mine, suggested, create } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const taken = new Set(categories.map((c) => c.name.toLowerCase()));
    const mine = categories.filter((c) => !q || c.name.toLowerCase().includes(q));
    // Common ones show when there's nothing of your own yet, or when you type.
    const suggested =
      categories.length === 0 || q
        ? SUGGESTED.filter((s) => !taken.has(s.name.toLowerCase()) && (!q || s.name.toLowerCase().includes(q))).map((s) => ({
            ...s,
            isNew: true,
          }))
        : [];
    const exact = taken.has(q) || SUGGESTED.some((s) => s.name.toLowerCase() === q);
    const create = q && !exact ? { name: query.trim().slice(0, 100), color: nextSwatch(categories), isNew: true } : null;
    return { mine, suggested, create };
  }, [query, categories]);

  return (
    <Combobox value={value} onChange={(v) => onChange(v || null)} by={same} immediate onClose={() => setQuery("")}>
      <div className="relative">
        <CategoryDot
          color={value?.color}
          className={clsx("absolute left-[13px] top-1/2 -translate-y-1/2", !value && "opacity-0")}
        />
        <ComboboxInput
          id={id}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          displayValue={(c) => c?.name || ""}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={categories.length ? "Choose one, or type a new name" : "Type a name, or pick a common one"}
          className={clsx(inputClass, value && "pl-[30px]", "pr-[38px]", invalid && "border-danger/60")}
        />
        <ComboboxButton className="absolute inset-y-0 right-0 grid w-[38px] place-items-center rounded-r-[10px] text-night-400 hover:text-night-50">
          <ChevronDown className="h-[16px] w-[16px]" aria-hidden="true" />
          <span className="sr-only">Show categories</span>
        </ComboboxButton>
      </div>

      <ComboboxOptions
        anchor="bottom start"
        className={clsx(
          menuPanelClass,
          "max-h-[280px] w-[var(--input-width)] overflow-y-auto [--anchor-gap:6px] [--anchor-max-height:280px] empty:invisible",
        )}
      >
        {mine.length > 0 && (
          <>
            {suggested.length > 0 && <Heading>Yours</Heading>}
            {mine.map((c) => (
              <Option key={c.id} value={c}>
                <CategoryDot color={c.color} />
                <span className="truncate">{c.name}</span>
              </Option>
            ))}
          </>
        )}
        {suggested.length > 0 && (
          <>
            <Heading>Common for freelancers</Heading>
            {suggested.map((c) => (
              <Option key={c.name} value={c}>
                <CategoryDot color={c.color} />
                <span className="truncate">{c.name}</span>
              </Option>
            ))}
          </>
        )}
        {create && (
          <Option value={create}>
            <Plus className="h-[14px] w-[14px] shrink-0 text-night-400" aria-hidden="true" />
            <span className="truncate">
              New category <span className="text-night-50">&ldquo;{create.name}&rdquo;</span>
            </span>
          </Option>
        )}
        {!mine.length && !suggested.length && !create && (
          <p className="px-[10px] py-[8px] text-[13px] text-night-400">Type a name to make a category.</p>
        )}
      </ComboboxOptions>
    </Combobox>
  );
}
