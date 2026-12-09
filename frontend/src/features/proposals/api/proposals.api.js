import api from "../../../api/client";
import { allPages } from "../../../api/helpers";

export { errorText } from "../../../api/helpers";

const AI = "/api/ai";
const data = (r) => r.data;

// Everything except the list and state calls asks Gero's AI to do something,
// unless it's a save of the person's own edits.
export const proposalsApi = {
  list: () => allPages(`${AI}/ai-requests/`),
  state: (id) => api.get(`${AI}/ai-requests/${id}/workflow_state/`).then(data),
  remove: (id) => api.delete(`${AI}/ai-requests/${id}/`),

  // The brief: read a new one (text and/or a PDF or Word file), read it again.
  create: ({ message, file }) => {
    const form = new FormData();
    if (message) form.append("message", message);
    if (file) form.append("file", file);
    return api.post(`${AI}/ai-requests/`, form, { headers: { "Content-Type": "multipart/form-data" } }).then(data);
  },
  retry: (id) => api.post(`${AI}/ai-requests/${id}/retry/`).then(data),
  saveBrief: (id, spec) => api.patch(`${AI}/ai-requests/${id}/`, { parsed_output: spec }).then(data),
  rereadBrief: (id, feedback) => api.patch(`${AI}/ai-requests/${id}/`, { feedback }).then(data),

  makeHours: (id, feedback = "") => api.post(`${AI}/scope-analysis/`, { request_id: id, feedback }).then(data),
  saveHours: (id, edits) => api.post(`${AI}/scope-analysis/`, { request_id: id, manual_edits: edits }).then(data),

  makePrice: (id, feedback = "") => api.post(`${AI}/pricing/`, { request_id: id, feedback }).then(data),
  savePrice: (id, edits) => api.post(`${AI}/pricing/`, { request_id: id, manual_edits: edits }).then(data),

  makeProposal: (id) => api.post(`${AI}/proposal/`, { request_id: id }).then(data),
  saveProposal: (id, { title, text }) => api.put(`${AI}/proposal/`, { request_id: id, title, proposal_text: text }).then(data),

  makeContract: (id) => api.post(`${AI}/contract/`, { request_id: id }).then(data),
  saveContract: (id, { title, text }) =>
    api.put(`${AI}/contract/`, { request_id: id, contract_title: title, contract_text: text }).then(data),

  makeProject: (id, clientId) => api.post(`${AI}/project-plan/`, { request_id: id, client_id: clientId || undefined }).then(data),
};

// What went wrong, in words, for AI calls that can be slow or unavailable.
export function aiErrorText(err, fallback = "That didn't work. Try again.") {
  const status = err?.response?.status;
  const body = err?.response?.data || {};
  if (!err?.response) return "Can't reach Gero. Check your connection.";
  if (body.problems?.length) return `${body.error} ${body.problems[0]}`;
  if (status === 503) return body.error || "Gero's AI isn't available right now. Try again in a little while.";
  if (status === 400 && body.error) return body.error;
  if (status === 422) return "The AI's answer didn't come back in a usable shape. Try again.";
  return body.error || body.message || fallback;
}
