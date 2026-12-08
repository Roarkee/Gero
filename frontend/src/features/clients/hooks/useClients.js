import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as clientApi from "../api/clientApi";

// Every client query starts with "clients", so invalidating ["clients"]
// refreshes the list, each client page and the intelligence in one go.
// ["clients"] on its own is the full list, shared with the projects and
// invoices pickers.
export const clientKeys = {
  all: ["clients"],
  list: () => ["clients"],
  detail: (id) => ["clients", "detail", String(id)],
  dashboardIntelligence: () => ["clients", "dashboardIntelligence"],
  clientIntelligence: (id) => ["clients", "intelligence", String(id)],
  activities: (id) => ["clients", "activities", String(id)],
  invoices: (id) => ["clients", "invoices", String(id)],
};

// What else shows client numbers: the home dashboard.
function refreshClients(queryClient) {
  queryClient.invalidateQueries({ queryKey: clientKeys.all });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
}

// ── Queries ──────────────────────────────────────────────────────────────────

export const useClients = () =>
  useQuery({
    queryKey: clientKeys.list(),
    queryFn: clientApi.fetchClients,
  });

export const useClientDetail = (id) =>
  useQuery({
    queryKey: clientKeys.detail(id),
    queryFn: () => clientApi.fetchClientDetail(id),
    enabled: !!id,
  });

export const useDashboardIntelligence = () =>
  useQuery({
    queryKey: clientKeys.dashboardIntelligence(),
    queryFn: clientApi.fetchDashboardIntelligence,
  });

export const useClientIntelligence = (id) =>
  useQuery({
    queryKey: clientKeys.clientIntelligence(id),
    queryFn: () => clientApi.fetchClientIntelligence(id),
    enabled: !!id,
  });

// A client's history, a page at a time (newest first).
export const useClientActivities = (id) =>
  useInfiniteQuery({
    queryKey: clientKeys.activities(id),
    queryFn: ({ pageParam }) => clientApi.fetchClientActivities({ id, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => last.next,
    enabled: !!id,
  });

export const useClientInvoices = (id) =>
  useQuery({
    queryKey: clientKeys.invoices(id),
    queryFn: () => clientApi.fetchClientInvoices(id),
    enabled: !!id,
  });

// ── Mutations ────────────────────────────────────────────────────────────────

export const useCreateClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.createClient,
    onSuccess: () => refreshClients(queryClient),
  });
};

// Changes show at once in the list (and so on the pipeline board), then the
// server's answer replaces them. A failed save puts the old list back.
export const useUpdateClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.updateClient,
    onMutate: async ({ id, ...changes }) => {
      await queryClient.cancelQueries({ queryKey: clientKeys.list(), exact: true });
      const previous = queryClient.getQueryData(clientKeys.list());
      queryClient.setQueryData(clientKeys.list(), (old) =>
        Array.isArray(old) ? old.map((c) => (c.id === id ? { ...c, ...changes } : c)) : old,
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(clientKeys.list(), context.previous);
    },
    onSettled: () => refreshClients(queryClient),
  });
};

export const useDeleteClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.deleteClient,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: clientKeys.detail(id) });
      refreshClients(queryClient);
      // Their projects went with them.
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
};

export const useScheduleFollowUp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.scheduleFollowUp,
    onSuccess: () => refreshClients(queryClient),
  });
};

export const useLogActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.createClientActivity,
    onSuccess: () => refreshClients(queryClient),
  });
};

export const useInviteClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.inviteClient,
    onSuccess: () => refreshClients(queryClient),
  });
};

export const useDismissAttention = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clientApi.dismissAttention,
    onSuccess: () => refreshClients(queryClient),
  });
};

