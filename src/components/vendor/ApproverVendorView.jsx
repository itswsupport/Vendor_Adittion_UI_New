"use client";

// One request as an approver sees it (ct_vendor_form_view.jsp and its siblings): employee,
// supplier, attachments, approval history — plus the Approve / Reject card while a step at
// this level is pending with the logged-in approver (same rule as the JSP).
import { Suspense } from "react";
import PageTitle from "@/components/ui/common/PageTitle";
import EmployeeDetailsSection from "./EmployeeDetailsSection";
import SupplierDetailsSection from "./SupplierDetailsSection";
import AttachmentsSection from "./AttachmentsSection";
import ApprovalHistoryTable from "./ApprovalHistoryTable";
import ApproverActionCard from "./ApproverActionCard";
import { PageError, PageLoader } from "./PageState";
import { useAuth } from "@/context/AuthContext";
import { useVendorDetails } from "@/hooks/useVendorDetails";

function View({ level, returnPath }) {
  const { user } = useAuth();
  const { vendor, loading, error, reload } = useVendorDetails();
  if (loading) return <PageLoader />;
  if (error) return <PageError message={error} onRetry={reload} />;

  const me = String(user?.global_emp_code ?? "");
  const actions = vendor.vendorActionList || [];
  const pendingWithMe = Number(vendor.vendorStatus) === 0 && actions.some(
    (a) => String(a.approverCode ?? a.approvalActionAutho) === me
      && Number(a.level ?? a.approvalLevelOf) === level
      && Number(a.action ?? a.approvalAction) === 0
  );

  return (
    <>
      <EmployeeDetailsSection employee={vendor.empDetails} creationDate={vendor.vendorRegDate} />
      <SupplierDetailsSection vendor={vendor} />
      <AttachmentsSection vendor={vendor} />
      <ApprovalHistoryTable actions={actions} />
      {pendingWithMe && <ApproverActionCard vendor={vendor} level={level} returnPath={returnPath} />}
    </>
  );
}

export default function ApproverVendorView({ title, level, returnPath }) {
  return (
    <div>
      <PageTitle title={title} />
      <Suspense fallback={<PageLoader />}>
        <View level={level} returnPath={returnPath} />
      </Suspense>
    </div>
  );
}
