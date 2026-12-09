import api from "./client";

// Every page of a paginated list, as one array.
export async function allPages(url, params = {}) {
  const rows = [];
  let page = 1;
  // A safety stop well beyond any real account.
  while (page < 200) {
    const { data } = await api.get(url, { params: { ...params, page } });
    if (Array.isArray(data)) return data;
    rows.push(...(data.results || []));
    if (!data.next) break;
    page += 1;
  }
  return rows;
}

// The reason a request failed, in words a person can act on.
export function errorText(err, fallback = "Something went wrong") {
  const data = err?.response?.data;
  if (!data) return err?.message === "Network Error" ? "Can't reach the server. Check your connection." : fallback;
  if (typeof data === "string") return fallback;
  if (data.detail) return String(data.detail);
  const first = Object.values(data)[0];
  if (Array.isArray(first)) return String(first[0]);
  if (typeof first === "string") return first;
  return fallback;
}
