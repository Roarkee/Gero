import api from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";
import { allPages } from "../../../api/helpers";

export { errorText } from "../../../api/helpers";

export const invoicesApi = {
  // The invoice list isn't paginated: it comes back whole.
  getInvoices: async (params = {}) => {
    const { data } = await api.get(API_ENDPOINTS.INVOICES, { params });
    return Array.isArray(data) ? data : data.results || [];
  },
  getInvoice: async (id) => (await api.get(API_ENDPOINTS.INVOICE_DETAIL(id))).data,
  createInvoice: async (data) => (await api.post(API_ENDPOINTS.INVOICES, data)).data,
  updateInvoice: async ({ id, ...data }) => (await api.patch(API_ENDPOINTS.INVOICE_DETAIL(id), data)).data,
  deleteInvoice: async (id) => (await api.delete(API_ENDPOINTS.INVOICE_DETAIL(id))).data,

  sendInvoice: async (id) => (await api.post(API_ENDPOINTS.INVOICE_SEND(id))).data,
  markSent: async (id) => (await api.post(API_ENDPOINTS.INVOICE_MARK_SENT(id))).data,
  sendReminder: async (id) => (await api.post(API_ENDPOINTS.INVOICE_RESEND(id))).data,
  cancelInvoice: async (id) => (await api.post(API_ENDPOINTS.INVOICE_CANCEL(id))).data,
  duplicateInvoice: async (id) => (await api.post(API_ENDPOINTS.INVOICE_DUPLICATE(id))).data,

  downloadPDF: async (id) =>
    (await api.get(API_ENDPOINTS.INVOICE_DOWNLOAD_PDF(id), { responseType: "blob" })).data,

  // Tracked time that isn't billed yet, and adding it as lines.
  getUnbilledTime: async (id) => (await api.get(API_ENDPOINTS.INVOICE_UNBILLED_TIME(id))).data,
  addTime: async ({ id, entryIds }) =>
    (await api.post(API_ENDPOINTS.INVOICE_GENERATE_FROM_TIME(id), { entry_ids: entryIds })).data,

  // Payments
  getPayments: () => allPages(API_ENDPOINTS.INVOICE_PAYMENTS),
  recordPayment: async (data) => (await api.post(API_ENDPOINTS.INVOICE_PAYMENTS, data)).data,
  removePayment: async (id) => (await api.delete(API_ENDPOINTS.INVOICE_PAYMENT_DETAIL(id))).data,
};

// Saves the invoice PDF to the device.
export async function savePdf(invoice) {
  const blob = await invoicesApi.downloadPDF(invoice.id);
  const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoice.invoice_number || "invoice"}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// The page the client opens to see and pay the invoice.
export const clientLink = (invoice) => `${window.location.origin}/invoice/${invoice.id}`;
