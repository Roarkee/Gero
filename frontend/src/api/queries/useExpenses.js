import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../client";
import { API_ENDPOINTS } from "../endpoints";

// An expense changes a project's costs, so its budget, profit and health
// figures are refetched along with the expense lists.
function refreshAfterExpense(queryClient) {
  ["expenses", "projectBudget", "projectProfitability", "projectOverview", "projectHealth", "dashboard"].forEach((key) =>
    queryClient.invalidateQueries({ queryKey: [key] }),
  );
}

// Get expenses
export const useExpenses = (projectId = null) => {
  return useQuery({
    queryKey: ["expenses", projectId],
    queryFn: async () => {
      const response = await apiClient.get(API_ENDPOINTS.EXPENSES);
      const data = response.data.results || response.data;
      if (projectId) {
        return data.filter(e => e.project === projectId);
      }
      return data;
    },
  });
};

// Create expense
export const useCreateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (expenseData) => {
      const response = await apiClient.post(API_ENDPOINTS.EXPENSES, expenseData);
      return response.data;
    },
    onSuccess: () => {
      refreshAfterExpense(queryClient);
    },
  });
};

// Delete expense
export const useDeleteExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(API_ENDPOINTS.EXPENSE_DETAIL(id));
    },
    onSuccess: () => {
      refreshAfterExpense(queryClient);
    },
  });
};

// Get categories
export const useExpenseCategories = () => {
  return useQuery({
    queryKey: ["expense-categories"],
    queryFn: async () => {
      const response = await apiClient.get(API_ENDPOINTS.EXPENSE_CATEGORIES);
      return response.data.results || response.data;
    },
  });
};
