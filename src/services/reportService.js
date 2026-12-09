// Vendor Reports — converted from setting/jsVendorReports.jsp
import { apiGet } from "@/lib/api";

/**
 * New backend: GET /reports/vendor-requests?status=&categoryId=&fromDate=&toDate=
 *   -> { success, data: [VendorRequestSummary] }
 * Same rows as the old GET reports/list. Every filter is optional ("" = all):
 *   status     0 pending, 1 approved, 2 rejected
 *   categoryId vas_category_mst id
 *   fromDate   GST R1 month, exact text ("November,2025")
 *   toDate     GST 3B month, exact text
 */
export const getVendorReport = ({ status, categoryId, fromDate, toDate } = {}) =>
  apiGet("reports/vendor-requests", {
    status: status === "" ? undefined : status,
    categoryId: categoryId || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });
