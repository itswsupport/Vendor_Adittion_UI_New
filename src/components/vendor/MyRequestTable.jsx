"use client";

// The requester's own vendor requests in one status — converted from
// vendorPendingList() / vendorRejectList() in user/js_user_send_request.jsp.
import { useRouter } from "next/navigation";
import ViewIdButton from "./ViewIdButton";
import { additionNo } from "@/lib/vendorFields";
import DataTable from "@/components/ui/common/DataTable";
import StatusBadge from "./StatusBadge";
import { buildUrl } from "@/lib/urlCrypto";
import { formatDisplayDate } from "@/utils/dateUtils";

/**
 * rows      : already-flattened rows (flattenRequest)
 * viewPath  : page opened when the Vendor Addition No. is clicked
 *             (/User/VendorView, or /User/EditRequest for rejected requests)
 */
export default function MyRequestTable({ rows, loading, viewPath = "/User/VendorView", title, exportFileName }) {
  const router = useRouter();

  const columns = [
    {
      // Shows (and sorts / searches / exports) VACACA26001; the id still opens the page.
      key: "vendorAdditionNo",
      label: "VENDOR ADDITION NO.",
      width: 150,
      render: (row) => (
        <ViewIdButton id={additionNo(row)} onClick={() => router.push(buildUrl(viewPath, { id: row.id }))} />
      ),
    },
    { key: "vendorName", label: "SUPPLIER NAME" },
    { key: "categoryName", label: "CATEGORY" },
    { key: "subCategoryName", label: "SUB-CATEGORY" },
    { key: "vendorRegDate", label: "CREATION DATE", render: (row) => formatDisplayDate(row.vendorRegDate) },
    { key: "vendorStatus", label: "STATUS", render: (row) => <StatusBadge status={row.vendorStatus} /> },
  ];

  return (
    // The shared table (same as AMS): Excel / PDF / Print, search, filter, columns, density.
    <DataTable
      data={rows}
      columns={columns}
      loading={loading}
      reportTitle={title || (exportFileName ? exportFileName.replace(/_/g, " ") : "Vendor Requests")}
    />
  );
}
