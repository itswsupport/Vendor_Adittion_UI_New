import { API_BASE_URL } from "@/config/api";
import { getToken, saveRenewedToken, sessionExpired } from "@/lib/session";

// Every call to the backend sends the login token ("Authorization: Bearer <token>", from the
// login response). The backend answers 401 when it is missing, changed or expired — the user
// is then logged out (sessionExpired). 403 = signed in but not allowed: the backend's message
// is passed on so the screen can show it.

export function getApiBaseUrl() {
  return API_BASE_URL;
}

/** fetch() that keeps the renewed token the backend sends back on every allowed call. */
async function call(url, init) {
  const response = await fetch(url, init);
  saveRenewedToken(response);
  return response;
}

function ensureTrailingSlash(url) {
  const [path, query] = url.split("?");
  const slashed = path.endsWith("/") ? path : path + "/";
  return query ? `${slashed}?${query}` : slashed;
}

/** The Authorization header for the signed-in user ({} when there is no token). */
export function authHeader() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
    ...authHeader(),
  };
}

function absoluteUrl(endpoint, params = {}) {
  const base = API_BASE_URL.startsWith("http")
    ? API_BASE_URL
    : `${typeof window !== "undefined" ? window.location.origin : ""}${API_BASE_URL}`;
  const url = new URL(ensureTrailingSlash(`${base}/${endpoint}`));
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) url.searchParams.append(key, value);
  });
  return url.toString();
}

/** 401 → log out. Any other error → an Error carrying the backend's message when it sent one. */
async function failure(response) {
  if (response.status === 401) sessionExpired();
  let message = "";
  try {
    const body = await response.json();
    message = body?.message || "";
  } catch {
    /* not JSON */
  }
  return new Error(message || `API Error: ${response.status}`);
}

export async function apiGet(endpoint, params = {}) {
  const response = await call(absoluteUrl(endpoint, params), {
    method: "GET",
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw await failure(response);
  return response.json();
}

export async function apiPost(endpoint, data, isFormData = false) {
  const headers = isFormData ? { ...authHeader() } : getAuthHeaders();
  const response = await call(ensureTrailingSlash(`${API_BASE_URL}/${endpoint}`), {
    method: "POST",
    headers,
    body: isFormData ? data : JSON.stringify(data),
  });
  if (!response.ok) throw await failure(response);
  return response.json();
}

async function sendForm(method, endpoint, data) {
  const params = new URLSearchParams();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== null && value !== undefined) params.append(key, String(value));
  });
  const response = await call(ensureTrailingSlash(`${API_BASE_URL}/${endpoint}`), {
    method,
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...authHeader() },
    body: params.toString(),
  });
  if (!response.ok) throw await failure(response);
  return response.json();
}

export const apiPostForm = (endpoint, data) => sendForm("POST", endpoint, data);
export const apiPutForm = (endpoint, data) => sendForm("PUT", endpoint, data);

/**
 * JSON request to the new backend. Returns the { success, message, data } envelope EVEN on
 * 4xx/5xx (e.g. 409 "Category already exists"), so screens can show the backend's message.
 * Throws only when the server could not be reached or did not answer with JSON.
 */
async function sendJson(method, endpoint, data) {
  const response = await call(ensureTrailingSlash(`${API_BASE_URL}/${endpoint}`), {
    method,
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (response.status === 401) sessionExpired();
  let body = null;
  try { body = await response.json(); } catch (e) {}
  if (body && typeof body === "object") return body;
  throw new Error(`API Error: ${response.status}`);
}

export const apiPostJson = (endpoint, data) => sendJson("POST", endpoint, data);
export const apiPutJson = (endpoint, data) => sendJson("PUT", endpoint, data);

/**
 * multipart/form-data POST to the new backend (requests with attachments). Like sendJson it
 * returns the { success, message, data } envelope even on 4xx/5xx, so the backend's message
 * (e.g. "No Approver-1 has been assigned in Login Access …") can be shown to the user.
 */
export async function apiPostMultipart(endpoint, formData) {
  const response = await call(ensureTrailingSlash(`${API_BASE_URL}/${endpoint}`), {
    method: "POST",
    headers: { ...authHeader() }, // no Content-Type: the browser sets the multipart boundary
    body: formData,
  });
  if (response.status === 401) sessionExpired();
  let body = null;
  try { body = await response.json(); } catch (e) {}
  if (body && typeof body === "object") return body;
  if (response.status === 413) throw new Error("The attachments are too large (max 2 MB each).");
  throw new Error(`API Error: ${response.status}`);
}

export async function apiDelete(endpoint, params = {}) {
  const response = await call(absoluteUrl(endpoint, params), {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!response.ok) throw await failure(response);
  return response.json();
}
