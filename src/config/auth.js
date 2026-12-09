/**
 * Where unauthenticated and logged-out users get sent.
 *
 *   NEXT_PUBLIC_LOGIN_MODE=portal  — live: the app is launched from the REPL portal
 *                                    (/vas/login_check/?emp_code=...), so users are
 *                                    handed back to the portal.
 *   NEXT_PUBLIC_LOGIN_MODE=local   — dev: the app owns its /Login page.
 *
 * Default is "portal" so that a build with no env configured behaves like production.
 */

import { BASE_PATH } from "./api";

export const LOGIN_MODE = process.env.NEXT_PUBLIC_LOGIN_MODE || "portal";

// Where users land back on the portal (Home link, logout). Same as logout_url in jsConstants.jsp.
export const PORTAL_DASHBOARD_URL =
  process.env.NEXT_PUBLIC_PORTAL_DASHBOARD_URL ||
  "https://replportal.co.in:8443/portal/dashboard.jsp";

// Fixed placeholder password the old login_check.jsp sent for portal hand-off logins.
export const PORTAL_LOGIN_PASS = process.env.NEXT_PUBLIC_PORTAL_LOGIN_PASS || "wfdsxz";

export const LOCAL_LOGIN_PATH = "/Login";

/** Someone hit a protected page without a session. */
export function redirectUnauthenticated(router) {
  if (LOGIN_MODE === "portal") {
    window.location.href = PORTAL_DASHBOARD_URL;
    return;
  }
  router.replace(LOCAL_LOGIN_PATH);
}

/** Where "leaving the app" lands: the portal live, our own login page locally. */
export function exitUrl() {
  return LOGIN_MODE === "portal" ? PORTAL_DASHBOARD_URL : `${BASE_PATH}${LOCAL_LOGIN_PATH}/`;
}

/** Someone logged out. Hard navigation — the reload is what clears React state. */
export function redirectAfterLogout() {
  window.location.href = exitUrl();
}
