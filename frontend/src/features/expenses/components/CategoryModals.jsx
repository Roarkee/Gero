import { useEffect, useState } from "react";
import { Check, Tag, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useDeleteCategory, useSaveCategory } from "../hooks/useExpenses";
import { errorText } from "../api/expenses.api";
import { SWATCHES, nextSwatch } from "../expenseLook";
import { Button, Field, Modal, Select, Spinner, focusRing, formatMoney, inputClass, plural, toNumber } from "@/components/app";

// New category, or a change to one: a name, a colour, and what goes in it.
export function CategoryModal({ open, onClose, category, categories = [] }) {
  const save = useSaveCategory();
  const [name, setName] = useState("");
  const [color, setColor] = useState(SWATCHES[0]);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(category?.name || "");
    setColor(category?.color || nextSwatch(categories));
    setDescription(category?.description || "");
    setError("");
    // Only on opening.
  }, [open, category?.id]);

  // An older category may have a colour that isn't one of the swatches.
  const swatches = category?.color && !SWATCHES.includes(category.color.toLowerCase()) ? [category.color, ...SWATCHES] : SWATCHES;

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Give it a name.");
    try {
      await save.mutateAsync({ id: category?.id, name: name.trim(), color, description: description.trim() });
      toast.success(category ? "Category saved" : "Category added");
      onClose();
    } catch (err) {
      setError(errorText(err, "Couldn't save the category"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Tag}
      size="sm"
      title={category ? "Edit category" : "New category"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="category-form" disabled={save.isPending}>
            {save.isPending && <Spinner />}
            {category ? "Save" : "Add category"}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="space-y-[16px]">
        <Field label="Name" htmlFor="cat-name">
          <input
            id="cat-name"
            autoFocus
            value={name}
            maxLength={100}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="Software & tools"
            aria-invalid={!!error || undefined}
            className={clsx(inputClass, error && "border-danger/60")}
          />
          {error && <p className="mt-[6px] text-[12.5px] text-danger-soft">{error}</p>}
        </Field>

        <div>
          <p className="mb-[8px] text-[13px] font-medium text-night-300">Colour</p>
          <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-[8px]">
            {swatches.map((swatch) => {
              const selected = swatch.toLowerCase() === (color || "").toLowerCase();
              return (
                <button
                  key={swatch}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={swatch}
                  onClick={() => setColor(swatch)}
                  className={clsx(
                    "grid h-[30px] w-[30px] place-items-center rounded-full transition-transform hover:scale-110",
                    selected && "ring-2 ring-night-50 ring-offset-2 ring-offset-night-800",
                    focusRing,
                  )}
                  style={{ background: swatch }}
                >
                  {selected && <Check className="h-[15px] w-[15px] text-night-950" strokeWidth={3} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <Field label="What goes in it" htmlFor="cat-description" hint="Optional. A reminder for later.">
          <input
            id="cat-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Design apps, hosting, fonts"
            className={inputClass}
          />
        </Field>
      </form>
    </Modal>
  );
}

// Deleting a category: its expenses have to move to another one first, and
// any budgets for it go with it.
export function DeleteCategoryModal({ open, onClose, category, categories = [] }) {
  const remove = useDeleteCategory();
  const others = categories.filter((c) => c.id !== category?.id);
  const [moveTo, setMoveTo] = useState("");

  useEffect(() => {
    if (open) setMoveTo(others[0] ? String(others[0].id) : "");
    // Only on opening.
  }, [open, category?.id]);

  if (!category) return null;
  const count = category.expense_count || 0;
  const budgets = category.budget_count || 0;
  const stuck = count > 0 && others.length === 0;

  const confirm = async () => {
    try {
      await remove.mutateAsync({ id: category.id, moveTo: count > 0 ? Number(moveTo) : undefined });
      toast.success(`${category.name} deleted`);
      onClose();
    } catch (err) {
      toast.error(errorText(err, "Couldn't delete the category"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Trash2}
      tone="danger"
      size="sm"
      title={`Delete ${category.name}?`}
      description={
        stuck
          ? `It has ${plural(count, "expense")}, and there's no other category to move them to. Add another category first.`
          : count > 0
            ? `Its ${plural(count, "expense")} (${formatMoney(toNumber(category.total_spent), 0)}) will move to the category you pick.`
            : "It has no expenses, so nothing else changes."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} disabled={stuck || remove.isPending || (count > 0 && !moveTo)}>
            {remove.isPending && <Spinner />}
            Delete category
          </Button>
        </>
      }
    >
      {(count > 0 && !stuck) || budgets > 0 ? (
        <div className="space-y-[14px]">
          {count > 0 && !stuck && (
            <Field label="Move its expenses to" htmlFor="cat-move">
              <Select id="cat-move" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {budgets > 0 && (
            <p className="text-[13px] leading-[19px] text-night-300">
              Its {budgets === 1 ? "budget is" : `${budgets} budgets are`} deleted too.
            </p>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
