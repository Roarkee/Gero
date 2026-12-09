import { useEffect, useState } from "react";
import { PiggyBank } from "lucide-react";
import toast from "react-hot-toast";

import { useCategories, useSaveBudget, useSaveCategory } from "../hooks/useExpenses";
import { errorText } from "../api/expenses.api";
import { PERIODS, periodName, periodRange, rangeText, todayIso } from "../expenseLook";
import CategoryPicker from "./CategoryPicker";
import { Button, Field, Modal, MoneyInput, Segmented, Spinner, formatMoney, inputClass, toNumber } from "@/components/app";

function FieldError({ children }) {
  return children ? <p className="mt-[6px] text-[12.5px] text-danger-soft">{children}</p> : null;
}

// A spending limit for one category over a stretch of time.
// New: pick the category, the amount and the period. `preset` fills it in
// (setting a past budget again). Editing changes only the amount.
export default function BudgetModal({ open, onClose, budget, preset, onSaved }) {
  const { data: categories = [] } = useCategories();
  const saveBudget = useSaveBudget();
  const saveCategory = useSaveCategory();

  const [category, setCategory] = useState(null);
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState("monthly");
  const [offset, setOffset] = useState(0);
  const [custom, setCustom] = useState({ start: "", end: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    const from = budget || preset;
    setCategory(
      from?.category
        ? categories.find((c) => c.id === from.category) || {
            id: from.category,
            name: from.category_name,
            color: from.category_color,
          }
        : null,
    );
    setAmount(from?.amount ? String(toNumber(from.amount)) : "");
    const p = from?.period && PERIODS.some((x) => x.value === from.period) ? from.period : "monthly";
    setPeriod(p);
    setOffset(0);
    setCustom(p === "custom" && budget ? { start: budget.start_date, end: budget.end_date } : { start: todayIso(), end: "" });
    setErrors({});
    // Only on opening.
  }, [open, budget?.id, preset]);

  const editing = !!budget;
  const option = PERIODS.find((p) => p.value === period);
  const range = period === "custom" ? custom : periodRange(period, offset);
  const busy = saveBudget.isPending || saveCategory.isPending;

  const submit = async (e) => {
    e.preventDefault();
    const problems = {};
    if (!editing && !category) problems.category = "Choose what the budget is for.";
    if (!(toNumber(amount) > 0)) problems.amount = "Enter the most you want to spend.";
    if (!editing && period === "custom") {
      if (!custom.start || !custom.end) problems.dates = "Pick when it starts and ends.";
      else if (custom.start > custom.end) problems.dates = "It has to end after it starts.";
    }
    if (Object.keys(problems).length) return setErrors(problems);

    try {
      let payload = { amount: toNumber(amount).toFixed(2) };
      if (editing) {
        payload.id = budget.id;
      } else {
        let categoryId = category.id;
        if (!categoryId) {
          const created = await saveCategory.mutateAsync({ name: category.name, color: category.color });
          categoryId = created.id;
          setCategory(created);
        }
        payload = { ...payload, category: categoryId, period, start_date: range.start, end_date: range.end };
      }
      const saved = await saveBudget.mutateAsync(payload);
      toast.success(editing ? "Budget updated" : "Budget set");
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const data = err?.response?.data || {};
      if (data.dates || data.category || data.amount) {
        setErrors({
          dates: data.dates && [].concat(data.dates)[0],
          category: data.category && [].concat(data.category)[0],
          amount: data.amount && [].concat(data.amount)[0],
        });
      } else toast.error(errorText(err, "Couldn't save the budget"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={PiggyBank}
      title={editing ? `${budget.category_name} budget` : "New budget"}
      description={
        editing
          ? `${periodName(budget)}. ${formatMoney(budget.spent_amount, 0)} spent so far.`
          : "The most you want to spend on one category. You'll get a notification at 80%, and if you go over."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="budget-form" disabled={busy}>
            {busy && <Spinner />}
            {editing ? "Save" : "Set budget"}
          </Button>
        </>
      }
    >
      <form id="budget-form" onSubmit={submit} noValidate className="space-y-[18px]">
        {!editing && (
          <Field
            label="Category"
            htmlFor="bg-category"
            hint={category?.isNew ? "A new category. It's added when you save." : null}
          >
            <CategoryPicker
              id="bg-category"
              categories={categories}
              value={category}
              onChange={(c) => {
                setCategory(c);
                setErrors((x) => ({ ...x, category: undefined, dates: undefined }));
              }}
              invalid={!!errors.category}
            />
            <FieldError>{errors.category}</FieldError>
          </Field>
        )}

        <Field label={editing ? "Limit" : "Up to"} htmlFor="bg-amount">
          <MoneyInput
            id="bg-amount"
            autoFocus={editing}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setErrors((x) => ({ ...x, amount: undefined }));
            }}
            aria-invalid={!!errors.amount || undefined}
          />
          <FieldError>{errors.amount}</FieldError>
        </Field>

        {!editing && (
          <div>
            <p className="mb-[8px] text-[13px] font-medium text-night-300">Every</p>
            <Segmented
              label="Budget period"
              options={PERIODS.map((p) => ({ value: p.value, label: p.label }))}
              value={period}
              onChange={(value) => {
                setPeriod(value);
                setErrors((x) => ({ ...x, dates: undefined }));
              }}
            />

            {period === "custom" ? (
              <div className="mt-[14px] grid grid-cols-2 gap-[10px]">
                <Field label="From" htmlFor="bg-start">
                  <input
                    id="bg-start"
                    type="date"
                    value={custom.start}
                    onChange={(e) => setCustom((c) => ({ ...c, start: e.target.value }))}
                    className={inputClass}
                  />
                </Field>
                <Field label="To" htmlFor="bg-end">
                  <input
                    id="bg-end"
                    type="date"
                    value={custom.end}
                    min={custom.start || undefined}
                    onChange={(e) => setCustom((c) => ({ ...c, end: e.target.value }))}
                    className={inputClass}
                  />
                </Field>
              </div>
            ) : (
              <div className="mt-[14px] rounded-[14px] border border-fg/[0.06] bg-night-900/60 p-[12px]">
                <Segmented
                  label="Which one"
                  options={[
                    { value: 0, label: option.now },
                    { value: 1, label: option.next },
                  ]}
                  value={offset}
                  onChange={setOffset}
                />
                <p className="mt-[10px] px-[2px] text-[13px] text-night-300">
                  Covers <span className="text-night-50">{rangeText(range.start, range.end)}</span>
                </p>
              </div>
            )}
            <FieldError>{errors.dates}</FieldError>
          </div>
        )}
      </form>
    </Modal>
  );
}
