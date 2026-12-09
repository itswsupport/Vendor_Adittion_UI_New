// Employee (requester) side — converted from user/js_user_dashboard.jsp,
// user/js_user_send_request.jsp and user/js_exiting_vendor.jsp.
// New backend: VendorRequestController (/vendor-requests).
import { apiGet, apiPost, apiPostMultipart } from "@/lib/api";
import { API_BASE_URL } from "@/config/api";
import { getToken } from "@/lib/session";

// Vendor request status codes (vas vendor_status)
export const VENDOR_STATUS = {
  PENDING: 0,
  APPROVED: 1,
  REJECTED: 2,
};

/** My requests by status. GET /vendor-requests/my?empCode=&status= -> [VendorRequestSummary] */
export const getMyRequests = (empCode, status) =>
  apiGet("vendor-requests/my", { empCode, status });

/**
 * The Vendor Addition No. the next request in this category would get (VA26CA001) — a preview,
 * the real number is given when the request is sent. GET /vendor-requests/next-number?categoryId=
 */
export const getNextAdditionNo = (categoryId) => apiGet("vendor-requests/next-number", { categoryId });

/** Full details of one vendor request. GET /vendor-requests/{id} -> VendorRequestDetail */
export const getVendorDetailsById = (id) => apiGet(`vendor-requests/${id}`);

/**
 * Send a new vendor addition request. POST /vendor-requests (multipart/form-data)
 * Fields: vendorName, vendorEmail, categoryId, subCategoryId, gstApplicable, supplierType,
 * gstR1, gst3B, remark, requestedBy + one file part per attachment (ATTACHMENTS[].key).
 */
export const sendVendorRequest = (formData) => apiPostMultipart("vendor-requests", formData);

/** Correct + re-submit a rejected request. POST /vendor-requests/{id}/resubmit (multipart). */
export const updateVendorRequest = (id, formData) =>
  apiPostMultipart(`vendor-requests/${id}/resubmit`, formData);

/** Raise an "existing vendor" request on an approved vendor (old backend — not moved yet). */
export const saveExistingVendorRequest = (formData) => apiPost("exitingVendor/save", formData, true);

/**
 * URL to view/download an attachment of a vendor request.
 * GET /vendor-requests/{id}/documents/{fileName}   (a stored path is reduced to its file name)
 * It opens in a new tab, which cannot send the Authorization header, so the login token goes
 * in ?access_token= (the backend accepts it there for attachments only).
 */
export const getAttachmentUrl = (vendorId, filePath) => {
  const fileName = String(filePath || "").replace(/^.*[\\/]/, "");
  const token = getToken();
  const query = token ? `?access_token=${encodeURIComponent(token)}` : "";
  return `${API_BASE_URL}/vendor-requests/${encodeURIComponent(vendorId)}/documents/${encodeURIComponent(fileName)}${query}`;
};
