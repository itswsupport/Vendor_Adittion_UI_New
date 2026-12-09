// Roles and role-based routing for VAS — converted from login_check.jsp (where to land
// after login) and sessionLogin.jsp → loginData() (which sidebar tabs to show).
//
// NOTE: each value is spelled exactly as db_ems.vas_role_master.role holds it (the backend returns
// that text at login). Rename a role there and rename it here and in the backend's BuiltInRole.java.
//   APPROVER-1 = level 1 (was CATEGOEY-HEAD), APPROVER-2 = level 3 (was HIGHER-AUTHORITY),
//   APPROVER-3 = level 4, final (was BUDGET-CONTROLLER).

export const ROLES = {
  EMPLOYEE: "EMPLOYEE",
  MD: "MD",
  ADMIN: "ADMIN",
  CATEGORY_HEAD: "APPROVER-1",
  SOURCING_HEAD: "SOURCING-HEAD",
  HIGHER_AUTHORITY: "APPROVER-2",
  BUDGET_CONTROLLER: "APPROVER-3",
  // Report-only role (id 12, was VENDOR-REPORT): opens Vendor Reports limited to the plants /
  // categories / sub categories of its Login Access row. Same as BuiltInRole.VENDOR_REPORT.
  VENDOR_REPORT: "REPORT-VIEWER",
  UNAUTHORISED: "UNAUTHORISED",
};

// Lenient match for REPORT-VIEWER only (as the backend's BuiltInRole.matches): case, spaces,
// "-" and "_" are ignored, so "REPORT VIEWER" saved in Role Master still works.
const roleKey = (r) => String(r || "").trim().toUpperCase().replace(/[\s_-]+/g, "");

// Who sees the Vendor Reports tab and pages (same as the backend's AuthUser.isReportViewer):
//   ONLY REPORT-VIEWER -> its Login Access plants / categories / sub categories
//   (ADMIN / MD / JMD no longer get it by default — they need REPORT-VIEWER ticked too.)
// The backend limits the data; this only decides whether the tab shows.
const REPORT_ROLE_KEYS = [ROLES.VENDOR_REPORT].map(roleKey);

export function isReportViewer(user) {
  return getUserAuthorities(user).some((r) => REPORT_ROLE_KEYS.includes(roleKey(r)));
}

// Approval levels, as used by the backend (vas_reporting_level_mst.reporting_level).
// Level 2 (Sourcing Head) was removed from the live flow (backend commit 908648d):
// Employee -> L1 Category Head -> L3 Higher Authority -> L4 Budget Controller.
export const APPROVAL_LEVELS = {
  [ROLES.CATEGORY_HEAD]: 1,
  [ROLES.SOURCING_HEAD]: 2,
  [ROLES.HIGHER_AUTHORITY]: 3,
  [ROLES.BUDGET_CONTROLLER]: 4,
};

// Dashboard route for each role.
export const ROLE_DASHBOARD = {
  [ROLES.EMPLOYEE]: "/User",
  [ROLES.MD]: "/User",
  [ROLES.CATEGORY_HEAD]: "/CategoryHead",
  [ROLES.SOURCING_HEAD]: "/SourcingHead",
  [ROLES.HIGHER_AUTHORITY]: "/HigherAuthority",
  [ROLES.BUDGET_CONTROLLER]: "/BudgetController",
  [ROLES.ADMIN]: "/AdminSetting",
};

/** All authorities of the logged-in user, in backend order. */
export function getUserAuthorities(user) {
  if (!user) return [];
  if (Array.isArray(user.authorities)) {
    return user.authorities.map((a) => a?.authority).filter(Boolean);
  }
  return [user.global_authority, user.global_authority1].filter(Boolean);
}

// The backend builds the role list from a Java HashSet, so its ORDER IS RANDOM.
// Never trust authorities[0]; pick the main role by this fixed priority instead.
// (Matches login_check.jsp: ADMIN + approver -> approver, HIGHER-AUTHORITY + CATEGORY -> HIGHER.)
const ROLE_PRIORITY = [
  ROLES.HIGHER_AUTHORITY,
  ROLES.BUDGET_CONTROLLER,
  ROLES.SOURCING_HEAD,
  ROLES.CATEGORY_HEAD,
  ROLES.ADMIN,
  ROLES.MD,
  ROLES.EMPLOYEE,
];

/** The user's main role (decides the landing dashboard and the role shown in the sidebar). */
export function getUserRole(user) {
  const auths = getUserAuthorities(user);
  return ROLE_PRIORITY.find((r) => auths.includes(r)) || auths[0] || null;
}

export function hasRole(user, role) {
  return getUserAuthorities(user).includes(role);
}

/**
 * Landing page after login, decided by the employee's role(s) in the database:
 *   APPROVER-2        -> /HigherAuthority   (also when combined with APPROVER-1)
 *   APPROVER-3        -> /BudgetController
 *   SOURCING-HEAD     -> /SourcingHead
 *   APPROVER-1        -> /CategoryHead
 *   ADMIN (alone)     -> /AdminSetting      (ADMIN + an approver role -> that approver)
 *   MD / EMPLOYEE     -> /User
 */
export function getDashboardPath(user) {
  return ROLE_DASHBOARD[getUserRole(user)] || "/User";
}

/**
 * Sidebar sections the user can see (sessionLogin.jsp → loginData()).
 * The "User" section (send request, my requests) is visible to everyone.
 */
export function getVisibleSections(user) {
  const auths = getUserAuthorities(user);
  const has = (r) => auths.includes(r);
  return {
    user: true,
    categoryHead: has(ROLES.CATEGORY_HEAD),
    sourcingHead: has(ROLES.SOURCING_HEAD),
    higherAuthority: has(ROLES.HIGHER_AUTHORITY),
    budgetController: has(ROLES.BUDGET_CONTROLLER),
    adminSetting: has(ROLES.ADMIN),
    // Only REPORT-VIEWER (see isReportViewer).
    reports: isReportViewer(user),
  };
}

/** Which role(s) may open a route prefix. Routes not listed are open to any logged-in user. */
export const ROUTE_ROLES = {
  "/CategoryHead": [ROLES.CATEGORY_HEAD],
  "/SourcingHead": [ROLES.SOURCING_HEAD],
  "/HigherAuthority": [ROLES.HIGHER_AUTHORITY],
  "/BudgetController": [ROLES.BUDGET_CONTROLLER],
  "/AdminSetting": [ROLES.ADMIN],
  "/VendorReports": [ROLES.VENDOR_REPORT], // the report and its View page
};

export function canAccessRoute(user, pathname) {
  const prefix = Object.keys(ROUTE_ROLES).find(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
  if (!prefix) return true;
  if (prefix === "/VendorReports") return isReportViewer(user);
  const auths = getUserAuthorities(user);
  return ROUTE_ROLES[prefix].some((r) => auths.includes(r));
}
