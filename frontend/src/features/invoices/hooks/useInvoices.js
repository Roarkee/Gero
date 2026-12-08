import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invoicesApi } from "../api/invoices.api";

// Every invoice query starts with "invoices", so one invalidation refreshes
// the list, each invoice, payments and unbilled time.
export const invoiceKeys = {
  all: ["invoices"],
  list: () => ["invoices", "list"],
  detail: (id) => ["invoices", "detail", String(id)],
  payments: () => ["invoices", "payments"],
  unbilled: (id) => ["invoices", "unbilled", String(id)],
};

// Invoices feed the client pages (what they owe and have paid), the home
// dashboard and project time (billed or not).
function refresh(queryClient) {
  queryClient.invalidateQueries({ queryKey: invoiceKeys.all });
  queryClient.invalidateQueries({ queryKey: ["clients"] });
  queryClient.invalidateQueries({ queryKey: ["dashboard"] });
}

function refreshTime(queryClient) {
  queryClient.invalidateQueries({ queryKey: ["project"] });
  queryClient.invalidateQueries({ queryKey: ["projects"] });
}

// ── Queries ──────────────────────────────────────────────────────────────────

export const useInvoices = () =>
  useQuery({ queryKey: invoiceKeys.list(), queryFn: () => invoicesApi.getInvoices() });

export const useInvoice = (id) =>
  useQuery({ queryKey: invoiceKeys.detail(id), queryFn: () => invoicesApi.getInvoice(id), enabled: !!id });

export const usePayments = () => useQuery({ queryKey: invoiceKeys.payments(), queryFn: invoicesApi.getPayments });

export const useUnbilledTime = (id, enabled = true) =>
  useQuery({
    queryKey: invoiceKeys.unbilled(id),
    queryFn: () => invoicesApi.getUnbilledTime(id),
    enabled: !!id && enabled,
    staleTime: 0,
  });

// ── Mutations ────────────────────────────────────────────────────────────────

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: invoicesApi.createInvoice, onSuccess: () => refresh(queryClient) });
};

export const useUpdateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: invoicesApi.updateInvoice,
    onSuccess: (invoice) => {
      queryClient.setQueryData(invoiceKeys.detail(invoice.id), invoice);
      refresh(queryClient);
      refreshTime(queryClient);
    },
  });
};

export const useDeleteInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: invoicesApi.deleteInvoice,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: invoiceKeys.detail(id) });
      refresh(queryClient);
      refreshTime(queryClient);
    },
  });
};

// send · markSent · sendReminder · cancelInvoice · duplicateInvoice
export const useInvoiceAction = (action) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => invoicesApi[action](id),
    onSuccess: () => {
      refresh(queryClient);
      if (action === "cancelInvoice") refreshTime(queryClient);
    },
  });
};

export const useAddTime = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: invoicesApi.addTime,
    onSuccess: () => {
      refresh(queryClient);
      refreshTime(queryClient);
    },
  });
};

export const useRecordPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: invoicesApi.recordPayment, onSuccess: () => refresh(queryClient) });
};

export const useRemovePayment = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: invoicesApi.removePayment, onSuccess: () => refresh(queryClient) });
};
