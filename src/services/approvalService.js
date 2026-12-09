// Approvers' side (Category Head, Higher Authority, Budget Controller …) — converted from
// category_head/js_category_head.jsp and the other approver JSPs.
// New backend: ApprovalController (/approvals).
import { apiGet, apiPostJson } from "@/lib/api";

// approval_level_of / reporting_level
export const APPROVAL_LEVEL = {
  CATEGORY_HEAD: 1,
  SOURCING_HEAD: 2,
  HIGHER_AUTHORITY: 3,
  BUDGET_CONTROLLER: 4,
};

/**
 * Requests on which this approver has a step at this level.
 * GET /approvals?approverCode=&level=&status=   status: 0 pending | 1 approved | 2 rejected
 */
export const getApprovalList = (approverCode, level, status) =>
  apiGet("approvals", { approverCode, level, status });

/**
 * Approve or reject. POST /approvals/{requestId}
 * body: { approverCode, level, decision: "APPROVE"|"REJECT", comment, vendorCode?, customerCode? }
 * Returns the { success, message } envelope, also on 4xx.
 */
export const decideRequest = (requestId, body) => apiPostJson(`approvals/${requestId}`, body);
