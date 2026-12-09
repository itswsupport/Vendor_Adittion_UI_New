"use client";

// The user's APPROVED vendor requests (Approved Vendor List). Shown under the User dashboard
// cards and on /User/ExistingVendorRequest. Opening one shows its details + approval history and
// a REQUEST EDIT button (/User/ExistingVendorView).
// API: GET /vendor-requests/my?empCode=&status=1
import { useRouter } from "next/navigation";
import DataTable from "@/components/ui/common/DataTable";
import ViewIdButton from "@/components/vendor/ViewIdButton";
import StatusBadge from "@/components/vendor/StatusBadge";
import { additionNo } from "@/lib/vendorFields";
import { buildUrl } from "@/lib/urlCrypto";
import { formatDisplayDate } from "@/utils/dateUtils";

export default function ExistingVendorTable({ rows, loading }) {
  const router = useRouter();

  const columns = [
    {
      key: "vendorAdditionNo",
      label: "VENDOR ADDITION NO.",
      width: 150,
      render: (row) => (
        <ViewIdButton id={additionNo(row)} onClick={() => router.push(buildUrl("/User/ExistingVendorView", { id: row.id }))} />
      ),
    },
    { key: "vendorName", label: "SUPPLIER NAME" },
    { key: "categoryName", label: "CATEGORY" },
    { key: "subCategoryName", label: "SUB-CATEGORY" },
    { key: "vendorRegDate", label: "CREATION DATE", render: (row) => formatDisplayDate(row.vendorRegDate) },
    { key: "status", label: "STATUS", render: () => <StatusBadge status={1} /> },
  ];

  return <DataTable data={rows} columns={columns} loading={loading} reportTitle="Approved Vendor List" />;
}
