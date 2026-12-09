"use client";

// Converted from setting/vendor_form_view.jsp (opened from Vendor Reports): one request, read only —
// employee, supplier, attachments and approval history. No Approve / Reject here.
import { Suspense } from "react";
import PageTitle from "@/components/ui/common/PageTitle";
import EmployeeDetailsSection from "@/components/vendor/EmployeeDetailsSection";
import SupplierDetailsSection from "@/components/vendor/SupplierDetailsSection";
import AttachmentsSection from "@/components/vendor/AttachmentsSection";
import ApprovalHistoryTable from "@/components/vendor/ApprovalHistoryTable";
import { PageError, PageLoader } from "@/components/vendor/PageState";
import { useVendorDetails } from "@/hooks/useVendorDetails";

function ReportVendorView() {
  const { vendor, loading, error, reload } = useVendorDetails();
  if (loading) return <PageLoader />;
  if (error) return <PageError message={error} onRetry={reload} />;

  return (
    <>
      <EmployeeDetailsSection employee={vendor.empDetails} creationDate={vendor.vendorRegDate} />
      <SupplierDetailsSection vendor={vendor} />
      <AttachmentsSection vendor={vendor} />
      <ApprovalHistoryTable actions={vendor.vendorActionList || []} />
    </>
  );
}

export default function VendorReportViewPage() {
  return (
    <div>
      <PageTitle title="VENDOR DETAILS - REPORT" />
      <Suspense fallback={<PageLoader />}>
        <ReportVendorView />
      </Suspense>
    </div>
  );
}
