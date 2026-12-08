import apiClient from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";

// The clients endpoint is paginated (20 a page). Pages that group or count
// clients need all of them, so follow `next` until the end.
export const fetchClients = async () => {
  const all = [];
  let url = API_ENDPOINTS.CLIENTS;
  while (url) {
    const { data } = await apiClient.get(url);
    if (Array.isArray(data)) return data;
    all.push(...(data.results || []));
    url = data.next;
  }
  return all;
};

export const fetchClientDetail = async (id) => {
  const { data } = await apiClient.get(API_ENDPOINTS.CLIENT_DETAIL(id));
  return data;
};

export const createClient = async (clientData) => {
  const { data } = await apiClient.post(API_ENDPOINTS.CLIENTS, clientData);
  return data;
};

export const updateClient = async ({ id, ...clientData }) => {
  const { data } = await apiClient.patch(API_ENDPOINTS.CLIENT_DETAIL(id), clientData);
  return data;
};

export const deleteClient = async (id) => {
  const { data } = await apiClient.delete(API_ENDPOINTS.CLIENT_DETAIL(id));
  return data;
};

export const fetchDashboardIntelligence = async () => {
  const { data } = await apiClient.get(API_ENDPOINTS.CLIENT_DASHBOARD_INTELLIGENCE);
  return data;
};

export const fetchClientIntelligence = async (id) => {
  const { data } = await apiClient.get(API_ENDPOINTS.CLIENT_DETAIL_INTELLIGENCE(id));
  return data;
};

// One page of a client's history, newest first.
export const fetchClientActivities = async ({ id, page = 1 }) => {
  const { data } = await apiClient.get(API_ENDPOINTS.CLIENT_ACTIVITIES(id), { params: { page } });
  if (Array.isArray(data)) return { results: data, next: null };
  return { results: data.results || [], next: data.next ? page + 1 : null };
};

export const createClientActivity = async ({ id, ...body }) => {
  const { data } = await apiClient.post(API_ENDPOINTS.CLIENT_ACTIVITIES(id), body);
  return data;
};

export const scheduleFollowUp = async ({ id, ...body }) => {
  const { data } = await apiClient.post(`${API_ENDPOINTS.CLIENT_DETAIL(id)}schedule_followup/`, body);
  return data;
};

export const inviteClient = async (id) => {
  const { data } = await apiClient.post(API_ENDPOINTS.CLIENT_INVITE(id));
  return data;
};

export const dismissAttention = async (id) => {
  const { data } = await apiClient.post(API_ENDPOINTS.CLIENT_DISMISS_ATTENTION(id));
  return data;
};

export const fetchClientInvoices = async (id) => {
  const { data } = await apiClient.get(API_ENDPOINTS.INVOICES, { params: { client: id } });
  return Array.isArray(data) ? data : data.results || [];
};
