import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { expensesApi } from "../api/expenses.api";

// Spending moves budgets, category totals, a project's costs and profit, and
// Home's figures, so a change to any of it refreshes all of them.
const AFFECTED = [
  ["expenses"],
  ["expense-categories"],
  ["budgets"],
  ["dashboard"],
  ["projectBudget"],
  ["projectProfitability"],
  ["projectOverview"],
  ["projectHealth"],
];

function useRefresh() {
  const queryClient = useQueryClient();
  return () => AFFECTED.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
}

// ── Expenses ─────────────────────────────────────────────────────────────────

// Filters: category, project (an id, or "none"), date_after, date_before.
export const useExpenses = (params = {}, options = {}) =>
  useQuery({ queryKey: ["expenses", "list", params], queryFn: () => expensesApi.list(params), ...options });

export function useSaveExpense() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (data) => (data.id ? expensesApi.update(data) : expensesApi.create(data)),
    onSuccess: refresh,
  });
}

export function useDeleteExpense() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: expensesApi.remove, onSuccess: refresh });
}

// ── Categories ───────────────────────────────────────────────────────────────

export const useCategories = () => useQuery({ queryKey: ["expense-categories"], queryFn: expensesApi.categories });

export function useSaveCategory() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (data) => (data.id ? expensesApi.updateCategory(data) : expensesApi.createCategory(data)),
    onSuccess: refresh,
  });
}

export function useDeleteCategory() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: expensesApi.removeCategory, onSuccess: refresh });
}

// ── Budgets ──────────────────────────────────────────────────────────────────

export const useBudgets = () => useQuery({ queryKey: ["budgets"], queryFn: expensesApi.budgets });

export const useBudget = (id) =>
  useQuery({
    queryKey: ["budgets", "one", String(id)],
    queryFn: () => expensesApi.budget(id),
    enabled: !!id,
    // A deleted or someone else's budget won't turn up on a second try.
    retry: (count, error) => error?.response?.status !== 404 && count < 2,
  });

export function useSaveBudget() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (data) => (data.id ? expensesApi.updateBudget(data) : expensesApi.createBudget(data)),
    onSuccess: refresh,
  });
}

export function useDeleteBudget() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: expensesApi.removeBudget, onSuccess: refresh });
}
