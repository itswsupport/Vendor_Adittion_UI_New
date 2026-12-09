"use client";

// Approved Vendor Details (Approved Vendor List → view). API: GET /vendor-requests/{id}
// Shows the approved vendor and its approval history. When the vendor changes later (name,
// address, turnover …), REQUEST EDIT opens the same details as an editable form; sending it
// (POST /vendor-requests/{id}/resubmit) moves the request back to Pending and through the
// approvers set in Login Access again (Approver-1 → 2 → 3, unset ones skipped).
//   approved again → back in the Approved Vendor List with the new details
//   rejected       → the Rejected list
import { Suspense, useState } from "react";
import { Pencil } from "lucide-react";
import PageTitle from "@/components/ui/common/PageTitle";
import EmployeeDetailsSection from "@/components/vendor/EmployeeDetailsSection";
import SupplierDetailsSection from "@/components/vendor/SupplierDetailsSection";
import AttachmentsSection from "@/components/vendor/AttachmentsSection";
import ApprovalHistoryTable from "@/components/vendor/ApprovalHistoryTable";
import VendorRequestForm from "@/components/vendor/VendorRequestForm";
import { PageError, PageLoader } from "@/components/vendor/PageState";
import { useVendorDetails } from "@/hooks/useVendorDetails";
import { VENDOR_STATUS } from "@/services/vendorRequestService";

function ApprovedVendorView() {
  const { vendor, loading, error, reload } = useVendorDetails();
  const [editing, setEditing] = useState(false);
  if (loading) return <PageLoader />;
  if (error) return <PageError message={error} onRetry={reload} />;

  // Only a fully approved request can be edited (a pending one is still with the approvers).
  const approved = Number(vendor.vendorStatus) === Number(VENDOR_STATUS.APPROVED);

  return (
    <>
      <EmployeeDetailsSection employee={vendor.empDetails} creationDate={vendor.vendorRegDate} />
      {editing ? (
        // key: remount the form if a different request is loaded. History sits below the attachments.
        <VendorRequestForm
          key={vendor.id}
          mode="edit"
          vendor={vendor}
          editApproved
          onCancel={() => setEditing(false)}
          afterAttachments={<ApprovalHistoryTable actions={vendor.vendorActionList || []} title="4. APPROVAL HISTORY" />}
        />
      ) : (
        <>
          <SupplierDetailsSection vendor={vendor} />
          <AttachmentsSection vendor={vendor} />
          <ApprovalHistoryTable actions={vendor.vendorActionList || []} title="4. APPROVAL HISTORY" />
          {approved && (
            <div className="flex justify-center mb-4">
              <button
                type="button"
                onClick={() => { setEditing(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="inline-flex items-center gap-2 bg-[#3482AE] text-white px-8 py-2 rounded text-sm font-semibold uppercase hover:bg-[#2a6d8f]"
              >
                <Pencil className="w-4 h-4" /> Edit
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function ApprovedVendorViewPage() {
  return (
    <div>
      <PageTitle title="APPROVED VENDOR DETAILS" />
      <Suspense fallback={<PageLoader />}>
        <ApprovedVendorView />
      </Suspense>
    </div>
  );
}
