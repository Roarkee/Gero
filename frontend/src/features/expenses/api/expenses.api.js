import api from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";
import { allPages } from "../../../api/helpers";

export { errorText } from "../../../api/helpers";

const BIG_PAGES = { page_size: 500 };

export const expensesApi = {
  // Filters: category, project (an id, or "none"), date_after, date_before.
  list: (params = {}) => allPages(API_ENDPOINTS.EXPENSES, { ...BIG_PAGES, ...params }),
  create: async (data) => (await api.post(API_ENDPOINTS.EXPENSES, data)).data,
  update: async ({ id, ...data }) => (await api.patch(API_ENDPOINTS.EXPENSE_DETAIL(id), data)).data,
  remove: async (id) => (await api.delete(API_ENDPOINTS.EXPENSE_DETAIL(id))).data,

  categories: () => allPages(API_ENDPOINTS.EXPENSE_CATEGORIES, BIG_PAGES),
  createCategory: async (data) => (await api.post(API_ENDPOINTS.EXPENSE_CATEGORIES, data)).data,
  updateCategory: async ({ id, ...data }) => (await api.patch(API_ENDPOINTS.EXPENSE_CATEGORY_DETAIL(id), data)).data,
  // A category with expenses needs somewhere to move them.
  removeCategory: async ({ id, moveTo }) =>
    (await api.delete(API_ENDPOINTS.EXPENSE_CATEGORY_DETAIL(id), { params: moveTo ? { move_to: moveTo } : {} })).data,

  budgets: () => allPages(API_ENDPOINTS.BUDGETS, BIG_PAGES),
  budget: async (id) => (await api.get(API_ENDPOINTS.BUDGET_DETAIL(id))).data,
  createBudget: async (data) => (await api.post(API_ENDPOINTS.BUDGETS, data)).data,
  updateBudget: async ({ id, ...data }) => (await api.patch(API_ENDPOINTS.BUDGET_DETAIL(id), data)).data,
  removeBudget: async (id) => (await api.delete(API_ENDPOINTS.BUDGET_DETAIL(id))).data,
};
