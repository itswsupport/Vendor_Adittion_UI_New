// Shared definitions for a vendor addition request — used by the request form, the edit
// (re-submit) form, every view page and the approver screens.

// Category id that needs the two "Vendor Audit" files (js_user_send_request.jsp: id == 2).
export const AUDIT_CATEGORY_ID = "2";

export const SUPPLIER_TYPES = ["VENDOR", "CUSTOMER CODE", "BOTH"];

export const MAX_FILE_MB = 2;

/**
 * The 11 attachments.
 *  key      : multipart part name AND key in the details' "documents" (new backend DocumentType)
 *  field    : property on the (legacy-shaped) vendor object the view pages read — see fromDetail()
 *  show     : "always" | "gstYes" | "gstNo" | "audit"
 *  required : must be attached on a NEW request
 */
export const ATTACHMENTS = [
  { key: "companyRegistration", field: "vendorCompRegMsme", label: "Company Registration Certificate and MSME if applicable", show: "always", required: true },
  { key: "panCard", field: "vendorPANno", label: "Copy of PAN Number", show: "always", required: true },
  { key: "aadhaarCard", field: "vendorAadhaarNo", label: "Copy of Aadhaar Number", show: "always", required: true },
  { key: "turnoverLetter", field: "turnoverDeclarationLetter", label: "Turnover Declaration Letter", show: "always", required: true },
  { key: "cancelledCheque", field: "vendorCanCheque", label: "Copy of Cancelled Cheque Folio", show: "always", required: true },
  {
    key: "registrationForm", field: "vendorRegistration", label: "Vendor Registration Form", show: "always", required: true,
    accept: ".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel",
  },
  { key: "gstRegistration", field: "gstRegistrationForm", label: "Copy of GST Registration", show: "gstYes", required: false },
  { key: "gstr1Gstr3b", field: "vendorGstr1Gstr3b", label: "Filing Details of (GSTR-1 / GSTR-3B)", show: "gstYes", required: true },
  { key: "nonGstDeclaration", field: "vendorNonGstDecl", label: "Declaration of Non GST Registration", show: "gstNo", required: true },
  { key: "auditFormOne", field: "gstAuditForm", label: "Vendor Audit File 1", show: "audit", required: true },
  { key: "auditFormTwo", field: "gstAuditFormTwo", label: "Vendor Audit File 2", show: "audit", required: true },
];

/**
 * The Vendor Addition No. shown to users: VACACA26001 (vendor_addition_no), or the plain id for
 * requests sent before that format existed. The id itself stays the key for URLs and API calls.
 */
export const additionNo = (row) => (row?.vendorAdditionNo ? row.vendorAdditionNo : row?.id ?? "");

/**
 * New backend VendorRequestDetail -> the vendor object the view / edit / approver pages read
 * (the old vendorDetailsById shape), so those pages need no other change. A row already in the
 * old shape is returned as it is.
 */
export function fromDetail(d) {
  if (!d || !d.summary) return d;
  const s = d.summary;
  const vendor = {
    id: s.id,
    vendorAdditionNo: s.vendorAdditionNo,
    vendorName: s.vendorName,
    vendorEmail: d.vendorEmail,
    vendorCategory: s.categoryId,
    vendorSubCategory: s.subCategoryId,
    categoryMasterList: { id: s.categoryId, categoryName: s.categoryName },
    subCategoryList: {
      id: s.subCategoryId,
      subCategoryName: s.subCategoryName,
      categoryMaster: { id: s.categoryId, categoryName: s.categoryName },
    },
    gstApplicable: d.gstApplicable,
    supplierType: s.supplierType,
    vendorGstR1: s.gstR1,
    vendorGst3B: s.gst3B,
    vendorRemark: d.remark,
    vendorRegDate: s.regDate,
    vendorRegTime: d.regTime,
    vendorRegBy: s.requesterCode,
    vendorStatus: s.status,
    vendorExistingStatus: s.existingStatus,
    vendorExistingComment: d.existingComment,
    vendorCode: s.vendorCode,
    customerCode: s.customerCode,
    updateVendorDate: d.updateVendorDate,
    // The levels that have an approver in Login Access now ([1, 3, 4] = all three); the last is final.
    approvalLevels: Array.isArray(d.approvalLevels) ? d.approvalLevels.map(Number) : null,
    empDetails: d.requester, // EmployeeDetailsSection reads the new employee shape too
    vendorActionList: d.approvals || [],
    existingVendorActionList: d.existingApprovals || [],
  };
  for (const a of ATTACHMENTS) vendor[a.field] = d.documents?.[a.key] || "Null";
  return vendor;
}

/** Is this attachment shown for the given GST choice and category? */
export function isAttachmentVisible(att, { gstApplicable, categoryId }) {
  switch (att.show) {
    case "gstYes": return gstApplicable === "YES";
    case "gstNo": return gstApplicable === "NO";
    case "audit": return String(categoryId) === AUDIT_CATEGORY_ID;
    default: return true;
  }
}

/** The backend stores the string "Null" when no file was attached. */
export function hasFile(path) {
  return !!path && path !== "Null" && path !== "null";
}

export function fileNameOf(path) {
  return hasFile(path) ? String(path).replace(/^.*[\\/]/, "") : "";
}

export function isTooLarge(file) {
  return !!file && file.size / 1024 > MAX_FILE_MB * 1024;
}

// --- Status -------------------------------------------------------------------

// vendorStatus on a request, and approvalAction on an approval-history row.
export const STATUS_META = {
  // Approval-history rows of the employee's own steps (level 0):
  //   11 = sent a new request, -1 = re-submitted a rejected request,
  //   12 = an APPROVED vendor edited and sent for approval again.
  // Colours as the TMS status badges (uitms/src/utils/statusUtils.js): a soft background with
  // darker text of the same colour — no black text.
  11: { label: "SUBMITTED", className: "bg-sky-100 text-sky-700" },
  "-1": { label: "RE-SUBMITTED", className: "bg-sky-100 text-sky-700" },
  12: { label: "RESUBMIT FOR APPROVAL", className: "bg-sky-100 text-sky-700" },
  0: { label: "PENDING", className: "bg-yellow-100 text-yellow-800" },
  1: { label: "APPROVED", className: "bg-green-100 text-green-800" },
  2: { label: "REJECTED", className: "bg-red-100 text-red-700" },
  3: { label: "REJECTED", className: "bg-red-100 text-red-700" },
  // Dynamic flow: an approver level with nobody active in Login Access was passed over.
  4: { label: "SKIPPED", className: "bg-gray-100 text-gray-600" },
};

/** Approval level code -> how users read it (1 = Approver-1, 3 = Approver-2, 4 = Approver-3). */
export const LEVEL_LABEL = { 1: "Approver-1", 2: "Sourcing Head", 3: "Approver-2", 4: "Approver-3" };

// --- GST R1 / GST 3B month ------------------------------------------------------
// The JSP stored these as jQuery-UI "MM,yy", e.g. "November,2026".

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

/** "November,2026" -> "2026-11" (value for <input type="month">) */
export function gstMonthToInput(value) {
  const m = String(value || "").match(/^([A-Za-z]+)\s*,\s*(\d{4})$/);
  if (!m) return "";
  const idx = MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase());
  return idx < 0 ? "" : `${m[2]}-${String(idx + 1).padStart(2, "0")}`;
}

/** "2026-11" -> "November,2026" */
export function inputToGstMonth(value) {
  const m = String(value || "").match(/^(\d{4})-(\d{2})$/);
  return m ? `${MONTHS[Number(m[2]) - 1]},${m[1]}` : "";
}

/** Earliest selectable month — the JSP used minDate "-4M". */
export function gstMinMonth(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth() - 4, 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

// --- Lists ----------------------------------------------------------------------

/** Flatten a request row for DataTable (it reads row[key] — no nested paths). */
// New backend rows (VendorRequestSummary) are already flat: categoryName, subCategoryName,
// requesterCode, requesterName, plantCode, departmentName, regDate, status. Old rows are nested.
export function flattenRequest(r) {
  return {
    ...r,
    vendorRegDate: r.vendorRegDate ?? r.regDate ?? "",
    vendorStatus: r.vendorStatus ?? r.status,
    vendorGstR1: r.vendorGstR1 ?? r.gstR1,
    vendorGst3B: r.vendorGst3B ?? r.gst3B,
    categoryName: r.categoryName ?? r.subCategoryList?.categoryMaster?.categoryName ?? r.categoryMasterList?.categoryName ?? "",
    subCategoryName: r.subCategoryName ?? r.subCategoryList?.subCategoryName ?? "",
    requesterCode: r.requesterCode ?? r.empDetails?.employeeCode ?? "",
    requesterName: r.requesterName ?? (r.empDetails ? `${r.empDetails.employeeFname || ""} ${r.empDetails.employeeLname || ""}`.trim() : ""),
    plantCode: r.plantCode ?? r.empDetails?.plant?.plantCode ?? "",
    deptName: r.departmentName ?? r.empDetails?.dept?.deptName ?? "",
  };
}

/** API responses are { status_code, message, response }. */
export function unwrap(res) {
  // New backend: { success, message, data }
  if (res && typeof res.success === "boolean") {
    if (!res.success) throw new Error(res.message || "Request failed");
    return res.data;
  }
  // Old backend: { status_code, message, response } (screens not moved over yet)
  if (res?.status_code && res.status_code !== 200) throw new Error(res.message || "Request failed");
  return res?.response;
}
