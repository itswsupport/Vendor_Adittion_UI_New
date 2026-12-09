/**
 * Centralized API configuration — single source of truth for the API base URL.
 *
 * Local and live differ only by environment values. The default "/vas/api" is a relative
 * path proxied to the Vendor Addition backend (<BACKEND_URL>/vendor) by the rewrite in
 * next.config.mjs, so it is correct in both places.
 *
 * Usage:
 *   import { API_BASE_URL } from "@/config/api";
 */

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/vas/api";

// Next's basePath. window.location and fetch() do not apply it automatically, so any
// hard navigation or static-file link has to prepend it explicitly.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "/vas";

export const getApiUrl = (endpoint) => `${API_BASE_URL}/${String(endpoint).replace(/^\//, "")}`;

export default API_BASE_URL;
