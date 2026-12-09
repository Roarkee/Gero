import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Tag, Trash2, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useCategories, useSaveCategory } from "../hooks/useExpenses";
import { CategoryDot, SUGGESTED } from "../expenseLook";
import { CategoryModal, DeleteCategoryModal } from "../components/CategoryModals";
import { errorText } from "../api/expenses.api";
import { Button, EmptyState, Page, PageHeader, focusRing, formatMoney, plural, toNumber } from "@/components/app";

// Common categories, one tap each, for an empty account.
function Starters({ categories }) {
  const save = useSaveCategory();
  const [adding, setAdding] = useState(null);
  const taken = new Set(categories.map((c) => c.name.toLowerCase()));
  const left = SUGGESTED.filter((s) => !taken.has(s.name.toLowerCase()));

  const add = async (s) => {
    setAdding(s.name);
    try {
      await save.mutateAsync(s);
      toast.success(`${s.name} added`);
    } catch (err) {
      toast.error(errorText(err, `Couldn't add ${s.name}`));
    } finally {
      setAdding(null);
    }
  };

  if (!left.length) return null;
  return (
    <div className="flex flex-wrap gap-[8px]">
      {left.map((s) => (
        <button
          key={s.name}
          type="button"
          disabled={!!adding}
          onClick={() => add(s)}
          className={clsx(
            "inline-flex h-[34px] items-center gap-[8px] rounded-full border border-fg/[0.1] px-[13px] text-[13.5px] text-night-300 transition-colors hover:border-fg/25 hover:text-night-50 disabled:opacity-60",
            focusRing,
          )}
        >
          {adding === s.name ? (
            <Plus className="h-[14px] w-[14px] animate-spin" aria-hidden="true" />
          ) : (
            <CategoryDot color={s.color} />
          )}
          {s.name}
        </button>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  const { data: categories = [], isLoading, isError, refetch } = useCategories();
  const [editing, setEditing] = useState(null); // a category, or "new"
  const [deleting, setDeleting] = useState(null);

  const newButton = (
    <Button variant="primary" onClick={() => setEditing("new")}>
      <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
      New category
    </Button>
  );

  return (
    <Page>
      <PageHeader
        title="Categories"
        description="Group what you spend, so you can see where the money goes."
        actions={newButton}
      />

      {isError ? (
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState
            icon={TriangleAlert}
            title="Couldn't load your categories"
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : isLoading ? (
        <div className="mt-[28px] space-y-[8px]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[60px] rounded-[14px] bg-fg/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-[28px] rounded-[24px] border border-fg/[0.06] bg-night-800 p-[24px] sm:p-[36px]">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-night-50">Start with a few common ones</h2>
          <p className="mt-[6px] max-w-[520px] text-[14px] leading-[21px] text-night-300">
            Tap to add any that fit your work. You can rename them, or make your own, any time.
          </p>
          <div className="mt-[20px]">
            <Starters categories={categories} />
          </div>
        </div>
      ) : (
        <>
          <div className="mt-[28px] overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
            <table className="w-full table-fixed text-left">
              <thead>
                <tr className="border-b border-fg/[0.06] text-[12px] text-night-400">
                  <th scope="col" className="px-[16px] py-[12px] font-medium sm:px-[20px]">
                    Category
                  </th>
                  <th scope="col" className="hidden w-[120px] px-[12px] py-[12px] font-medium md:table-cell">
                    Expenses
                  </th>
                  <th scope="col" className="hidden w-[110px] px-[12px] py-[12px] font-medium lg:table-cell">
                    Budgets
                  </th>
                  <th scope="col" className="w-[120px] px-[12px] py-[12px] text-right font-medium sm:w-[150px]">
                    Spent in all
                  </th>
                  <th scope="col" className="w-[84px] px-[12px] py-[12px] sm:w-[96px]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fg/[0.05]">
                {categories.map((c) => (
                  <tr key={c.id} className="group transition-colors hover:bg-fg/[0.025]">
                    <td className="px-[16px] py-[12px] sm:px-[20px]">
                      <Link to={`/expenses/list?category=${c.id}`} className={clsx("block min-w-0 rounded-[6px]", focusRing)}>
                        <span className="flex items-center gap-[10px]">
                          <CategoryDot color={c.color} className="h-[10px] w-[10px]" />
                          <span className="truncate text-[14.5px] font-medium text-night-50 group-hover:underline">{c.name}</span>
                        </span>
                        <span className="ml-[20px] mt-[2px] block truncate text-[12.5px] text-night-400">
                          <span className="md:hidden">{plural(c.expense_count || 0, "expense")}</span>
                          {c.description && (
                            <>
                              <span className="md:hidden"> · </span>
                              {c.description}
                            </>
                          )}
                        </span>
                      </Link>
                    </td>
                    <td className="hidden px-[12px] py-[12px] text-[13px] tabular-nums text-night-300 md:table-cell">
                      {c.expense_count || 0}
                    </td>
                    <td className="hidden px-[12px] py-[12px] text-[13px] tabular-nums text-night-300 lg:table-cell">
                      {c.budget_count ? plural(c.budget_count, "budget") : <span className="text-night-400">—</span>}
                    </td>
                    <td className="px-[12px] py-[12px] text-right text-[14px] tabular-nums text-night-50">
                      {formatMoney(toNumber(c.total_spent), 0)}
                    </td>
                    <td className="px-[12px] py-[12px]">
                      <span className="flex justify-end gap-[2px]">
                        <Button size="icon-sm" variant="ghost" onClick={() => setEditing(c)} title="Edit">
                          <Pencil className="h-[14px] w-[14px]" aria-hidden="true" />
                          <span className="sr-only">Edit {c.name}</span>
                        </Button>
                        <Button size="icon-sm" variant="danger-ghost" onClick={() => setDeleting(c)} title="Delete">
                          <Trash2 className="h-[14px] w-[14px]" aria-hidden="true" />
                          <span className="sr-only">Delete {c.name}</span>
                        </Button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {categories.length < 4 && (
            <div className="mt-[28px]">
              <p className="mb-[12px] flex items-center gap-[8px] text-[13px] text-night-400">
                <Tag className="h-[14px] w-[14px]" aria-hidden="true" />
                More you might use
              </p>
              <Starters categories={categories} />
            </div>
          )}
        </>
      )}

      {editing && (
        <CategoryModal
          open
          category={editing === "new" ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && <DeleteCategoryModal open category={deleting} categories={categories} onClose={() => setDeleting(null)} />}
    </Page>
  );
}
