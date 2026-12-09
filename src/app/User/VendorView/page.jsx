"use client";

// Converted from user/vendor_form_view.jsp  (vendorDetailsById)
import { Suspense } from "react";
import PageTitle from "@/components/ui/common/PageTitle";
import EmployeeDetailsSection from "@/components/vendor/EmployeeDetailsSection";
import SupplierDetailsSection from "@/components/vendor/SupplierDetailsSection";
import AttachmentsSection from "@/components/vendor/AttachmentsSection";
import ApprovalHistoryTable from "@/components/vendor/ApprovalHistoryTable";
import { PageError, PageLoader } from "@/components/vendor/PageState";
import { useVendorDetails } from "@/hooks/useVendorDetails";

function VendorView() {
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

export default function VendorViewPage() {
  return (
    <div>
      <PageTitle title="VENDOR ADDITION FORM" />
      <Suspense fallback={<PageLoader />}>
        <VendorView />
      </Suspense>
    </div>
  );
}
