import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ExternalLink, ReceiptText } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useProjects } from "../../projects/hooks/useProjects";
import { useCategories, useDeleteExpense, useSaveCategory, useSaveExpense } from "../hooks/useExpenses";
import { errorText } from "../api/expenses.api";
import { todayIso } from "../expenseLook";
import CategoryPicker from "./CategoryPicker";
import {
  Button,
  Field,
  Modal,
  MoneyInput,
  Select,
  Spinner,
  focusRing,
  inputClass,
  textareaClass,
  toNumber,
} from "@/components/app";

const FIELDS = ["title", "amount", "date", "category", "project", "description", "receipt_url"];

function blankForm(defaults = {}) {
  return {
    title: "",
    amount: "",
    date: todayIso(),
    category: defaults.category || null,
    project: defaults.projectId ? String(defaults.projectId) : "",
    description: "",
    receipt_url: "",
    is_recurring: false,
  };
}

function formOf(expense, categories) {
  return {
    title: expense.title || "",
    amount: expense.amount ? String(toNumber(expense.amount)) : "",
    date: expense.date || todayIso(),
    category: categories.find((c) => c.id === expense.category) || {
      id: expense.category,
      name: expense.category_name || "Category",
      color: expense.category_color,
    },
    project: expense.project ? String(expense.project) : "",
    description: expense.description || "",
    receipt_url: expense.receipt_url || "",
    is_recurring: !!expense.is_recurring,
  };
}

function problemsWith(form) {
  const problems = {};
  if (!form.title.trim()) problems.title = "Say what you paid for.";
  if (!(toNumber(form.amount) > 0)) problems.amount = "Enter what it cost.";
  if (!form.date) problems.date = "Pick the day you paid.";
  if (!form.category) problems.category = "Choose a category, or type a new one.";
  if (form.receipt_url.trim() && !/^https?:\/\/\S+$/i.test(form.receipt_url.trim()))
    problems.receipt_url = "Paste the full link, starting with https://";
  return problems;
}

function FieldError({ children }) {
  return children ? <p className="mt-[6px] text-[12.5px] text-danger-soft">{children}</p> : null;
}

// Log something you paid for, or change one you logged. `defaults` can preset
// the project (from a project's page) or the category (from a budget).
export default function ExpenseModal({ open, onClose, expense, defaults, onSaved }) {
  const { data: categories = [] } = useCategories();
  const { projectsQuery } = useProjects();
  const saveExpense = useSaveExpense();
  const saveCategory = useSaveCategory();
  const deleteExpense = useDeleteExpense();

  const [form, setForm] = useState(() => blankForm(defaults));
  const [errors, setErrors] = useState({});
  const [more, setMore] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Fill the form each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    const next = expense ? formOf(expense, categories) : blankForm(defaults);
    setForm(next);
    setErrors({});
    setConfirmDelete(false);
    setMore(!!(next.description || next.receipt_url || next.is_recurring));
    // Only on opening: categories arriving later mustn't wipe what's been typed.
  }, [open, expense?.id]);

  const projects = useMemo(() => {
    const list = projectsQuery.data?.results || projectsQuery.data || [];
    const byName = (a, b) => a.name.localeCompare(b.name);
    return {
      active: list.filter((p) => p.status !== "completed" && p.status !== "cancelled").sort(byName),
      finished: list.filter((p) => p.status === "completed" || p.status === "cancelled").sort(byName),
    };
  }, [projectsQuery.data]);

  const set = (key) => (e) => {
    const value = e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const busy = saveExpense.isPending || saveCategory.isPending;

  const submit = async (e) => {
    e.preventDefault();
    const problems = problemsWith(form);
    if (Object.keys(problems).length) {
      setErrors(problems);
      if (problems.receipt_url) setMore(true);
      return;
    }
    try {
      let categoryId = form.category.id;
      if (!categoryId) {
        const created = await saveCategory.mutateAsync({ name: form.category.name, color: form.category.color });
        categoryId = created.id;
        // If saving the expense fails, a second try shouldn't make it again.
        setForm((f) => ({ ...f, category: created }));
      }
      const saved = await saveExpense.mutateAsync({
        id: expense?.id,
        title: form.title.trim(),
        amount: toNumber(form.amount).toFixed(2),
        date: form.date,
        category: categoryId,
        project: form.project ? Number(form.project) : null,
        description: form.description.trim(),
        receipt_url: form.receipt_url.trim(),
        is_recurring: form.is_recurring,
      });
      toast.success(expense ? "Expense saved" : "Expense logged");
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const data = err?.response?.data;
      const fieldErrors =
        data && typeof data === "object" && !Array.isArray(data)
          ? Object.fromEntries(FIELDS.filter((f) => data[f]).map((f) => [f, [].concat(data[f])[0]]))
          : {};
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      else toast.error(errorText(err, "Couldn't save the expense"));
    }
  };

  const remove = async () => {
    try {
      await deleteExpense.mutateAsync(expense.id);
      toast.success("Expense deleted");
      onClose();
    } catch (err) {
      toast.error(errorText(err, "Couldn't delete the expense"));
    }
  };

  const footer = confirmDelete ? (
    <>
      <p className="mr-auto self-center text-[13.5px] text-night-300">Delete this expense for good?</p>
      <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
        Keep it
      </Button>
      <Button variant="danger" onClick={remove} disabled={deleteExpense.isPending}>
        {deleteExpense.isPending && <Spinner />}
        Delete
      </Button>
    </>
  ) : (
    <>
      {expense && (
        <Button variant="danger-ghost" className="mr-auto" onClick={() => setConfirmDelete(true)}>
          Delete
        </Button>
      )}
      <Button variant="ghost" onClick={onClose}>
        Cancel
      </Button>
      <Button variant="primary" type="submit" form="expense-form" disabled={busy}>
        {busy && <Spinner />}
        {expense ? "Save changes" : "Log expense"}
      </Button>
    </>
  );

  const receipt = /^https?:\/\/\S+$/i.test(form.receipt_url.trim()) ? form.receipt_url.trim() : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={ReceiptText}
      title={expense ? "Expense" : "Log an expense"}
      description={expense ? null : "Something you paid for to do your work."}
      footer={footer}
    >
      <form id="expense-form" onSubmit={submit} noValidate className="space-y-[16px]">
        <Field label="What you paid for" htmlFor="ex-title">
          <input
            id="ex-title"
            autoFocus={!expense}
            value={form.title}
            onChange={set("title")}
            maxLength={200}
            placeholder="Figma subscription, data bundle, taxi to a client…"
            aria-invalid={!!errors.title || undefined}
            className={clsx(inputClass, errors.title && "border-danger/60")}
          />
          <FieldError>{errors.title}</FieldError>
        </Field>

        <div className="grid grid-cols-2 gap-[10px]">
          <Field label="Amount" htmlFor="ex-amount">
            <MoneyInput id="ex-amount" value={form.amount} onChange={set("amount")} aria-invalid={!!errors.amount || undefined} />
            <FieldError>{errors.amount}</FieldError>
          </Field>
          <Field label="Date" htmlFor="ex-date">
            <input
              id="ex-date"
              type="date"
              value={form.date}
              onChange={set("date")}
              aria-invalid={!!errors.date || undefined}
              className={inputClass}
            />
            <FieldError>{errors.date}</FieldError>
          </Field>
        </div>

        <Field
          label="Category"
          htmlFor="ex-category"
          hint={form.category?.isNew && !errors.category ? "A new category. It's added when you save." : null}
        >
          <CategoryPicker
            id="ex-category"
            categories={categories}
            value={form.category}
            onChange={set("category")}
            invalid={!!errors.category}
          />
          <FieldError>{errors.category}</FieldError>
        </Field>

        <Field
          label="Project"
          htmlFor="ex-project"
          hint={
            form.project
              ? "Counts toward this project's costs and profit."
              : "Optional. Pick one if you spent it on a client's work."
          }
        >
          <Select id="ex-project" value={form.project} onChange={set("project")}>
            <option value="">Not for a project</option>
            {projects.active.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {projects.finished.length > 0 && (
              <optgroup label="Finished">
                {projects.finished.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
          <FieldError>{errors.project}</FieldError>
        </Field>

        <div>
          <button
            type="button"
            aria-expanded={more}
            aria-controls="ex-more"
            onClick={() => setMore((m) => !m)}
            className={clsx(
              "inline-flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-300 hover:text-night-50",
              focusRing,
            )}
          >
            <ChevronDown className={clsx("h-[15px] w-[15px] transition-transform", more && "rotate-180")} aria-hidden="true" />
            Note, receipt link, regular cost
          </button>

          {more && (
            <div id="ex-more" className="mt-[14px] space-y-[16px]">
              <Field label="Note" htmlFor="ex-note">
                <textarea
                  id="ex-note"
                  rows={2}
                  value={form.description}
                  onChange={set("description")}
                  placeholder="Anything you'll want to remember about it"
                  className={textareaClass}
                />
              </Field>

              <Field
                label="Receipt link"
                htmlFor="ex-receipt"
                hint={!errors.receipt_url ? "Where the receipt lives: Google Drive, an email, the seller's site." : null}
              >
                <div className="flex gap-[8px]">
                  <input
                    id="ex-receipt"
                    type="url"
                    inputMode="url"
                    value={form.receipt_url}
                    onChange={set("receipt_url")}
                    placeholder="https://"
                    aria-invalid={!!errors.receipt_url || undefined}
                    className={clsx(inputClass, errors.receipt_url && "border-danger/60")}
                  />
                  {receipt && expense?.receipt_url === receipt && (
                    <a
                      href={receipt}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={clsx(
                        "inline-flex h-[40px] shrink-0 items-center gap-[6px] rounded-[10px] border border-fg/[0.1] px-[12px] text-[13.5px] text-night-50 hover:border-fg/25",
                        focusRing,
                      )}
                    >
                      <ExternalLink className="h-[14px] w-[14px]" aria-hidden="true" />
                      Open
                    </a>
                  )}
                </div>
                <FieldError>{errors.receipt_url}</FieldError>
              </Field>

              <label className="flex cursor-pointer items-start gap-[10px]">
                <input
                  type="checkbox"
                  checked={form.is_recurring}
                  onChange={set("is_recurring")}
                  className="mt-[2px] h-[16px] w-[16px] rounded-[4px] border-fg/20 bg-night-900 text-accent focus:ring-accent/40 focus:ring-offset-night-800"
                />
                <span>
                  <span className="block text-[13.5px] text-night-50">It's a regular cost, like a subscription or rent</span>
                  <span className="mt-[2px] block text-[12.5px] text-night-400">
                    It's tagged Regular in your list. You still log each payment.
                  </span>
                </span>
              </label>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
