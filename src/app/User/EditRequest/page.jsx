"use client";

// Converted from user/user_reject_vendor_view.jsp (vendorRejectDetailsById + updateVendorRequest).
// A rejected request is corrected here and re-submitted; it starts the approval flow again at
// the Category Head (then Higher Authority, then Budget Controller), whoever rejected it.
import { Suspense } from "react";
import PageTitle from "@/components/ui/common/PageTitle";
import EmployeeDetailsSection from "@/components/vendor/EmployeeDetailsSection";
import VendorRequestForm from "@/components/vendor/VendorRequestForm";
import ApprovalHistoryTable from "@/components/vendor/ApprovalHistoryTable";
import { PageError, PageLoader } from "@/components/vendor/PageState";
import { useVendorDetails } from "@/hooks/useVendorDetails";

function EditRequest() {
  const { vendor, loading, error, reload } = useVendorDetails();
  if (loading) return <PageLoader />;
  if (error) return <PageError message={error} onRetry={reload} />;

  return (
    <>
      <EmployeeDetailsSection employee={vendor.empDetails} creationDate={vendor.vendorRegDate} />
      {/* key: remount the form if a different request is loaded. History sits below the attachments. */}
      <VendorRequestForm
        key={vendor.id}
        mode="edit"
        vendor={vendor}
        afterAttachments={<ApprovalHistoryTable actions={vendor.vendorActionList || []} title="4. APPROVAL HISTORY" />}
      />
    </>
  );
}

export default function EditRequestPage() {
  return (
    <div>
      <PageTitle title="VENDOR ADDITION FORM - RE-SUBMIT" />
      <Suspense fallback={<PageLoader />}>
        <EditRequest />
      </Suspense>
    </div>
  );
}
