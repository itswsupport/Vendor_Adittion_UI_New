// The browser-side session: what login saves in localStorage, and the login token every API
// call sends ("Authorization: Bearer <token>"). Shared by AuthContext and lib/api.js.
import { redirectAfterLogout } from "@/config/auth";

// Same key names the JSP app used, plus "token" (the backend's login token).
export const STORAGE_KEYS = [
  "user", "token", "global_emp_code", "global_authority", "global_authority1",
  "global_user_dept", "global_user_dept_id", "global_user_designation",
  "global_plant_id", "name", "lastActivity",
];

export function getToken() {
  try {
    return typeof window !== "undefined" ? localStorage.getItem("token") : null;
  } catch {
    return null;
  }
}

/** Session length: logged out after this much inactivity (industry-standard 30 minutes). */
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

// Time of the user's last activity (ms), in localStorage so that:
//  - the idle check works on CLOCK TIME, not a setTimeout (a timer is paused while the PC sleeps
//    or the tab is in the background, so it never fired);
//  - reopening / reloading the page after 30 idle minutes does not show the user as logged in;
//  - all VAS tabs share it — activity in one tab keeps the others alive.
const LAST_ACTIVITY_KEY = "lastActivity";
let lastWrite = 0;

/** Record activity now (written at most every 5 s — mousemove fires constantly). */
export function markActivity(force = false) {
  const now = Date.now();
  if (!force && now - lastWrite < 5000) return;
  lastWrite = now;
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
  } catch {
    /* storage blocked */
  }
}

/** Ms since the last activity in any tab; 0 when there is no record (= not idle). */
export function msSinceActivity() {
  try {
    const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return last > 0 ? Date.now() - last : 0;
  } catch {
    return 0;
  }
}

/** True when the last activity (in any tab) is 30 minutes or more ago. No record = not idle. */
export function isIdleExpired() {
  return msSinceActivity() >= IDLE_TIMEOUT_MS;
}

/** The "your session is about to end" warning opens this long before the 30 minutes are up. */
export const WARN_BEFORE_MS = 2 * 60 * 1000;

/** Response header the backend sends a renewed token in (sliding 30-minute session). */
export const RENEWED_TOKEN_HEADER = "X-Auth-Token";

/** While the user is active, the backend session is renewed at most this often (keep-alive). */
export const KEEP_ALIVE_EVERY_MS = 5 * 60 * 1000;

// When the backend last renewed the session. 0 = not yet in this page load (after a reload the
// token's age is unknown), so the first activity renews it straight away.
let lastRenewedAt = 0;
export const msSinceRenewed = () => Date.now() - lastRenewedAt;

/** Keep the renewed token from a backend response, so the session stays alive while in use. */
export function saveRenewedToken(response) {
  try {
    const token = response?.headers?.get(RENEWED_TOKEN_HEADER);
    if (token && localStorage.getItem("token")) {
      localStorage.setItem("token", token);
      lastRenewedAt = Date.now();
    }
  } catch {
    /* storage blocked */
  }
}

export function clearSession() {
  try {
    STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage blocked — nothing to clear */
  }
}

let redirecting = false;

/**
 * Session over: clear it, TELL the user (a message they must click), then leave the app — once,
 * however many calls / checks notice it at the same moment.
 *   idle = true   30 minutes with no activity on this screen
 *   idle = false  the backend refused the session (401: expired, 10-hour limit, changed token)
 */
export async function sessionExpired(idle = false) {
  if (redirecting || typeof window === "undefined") return;
  redirecting = true;
  clearSession();
  try {
    const { default: Swal } = await import("sweetalert2");
    Swal.close(); // e.g. the "about to expire" warning
    await Swal.fire({
      icon: "warning",
      title: "Session Expired",
      // Idle 30 minutes: the title only. Backend refused the session: a short line too.
      text: idle ? undefined : "Your session has expired. Please log in again.",
      confirmButtonText: "Login Again",
      confirmButtonColor: "#3482AE",
      allowOutsideClick: false,
      allowEscapeKey: false,
    });
  } catch {
    /* the message could not be shown — still leave */
  }
  redirectAfterLogout();
}
