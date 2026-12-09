"use client";

// Converted from budget_controller/budget_controller_vendor_form_view.jsp
// Final approval: the action card also asks for the Vendor Code / Customer Code the supplier
// type needs (VENDOR → vendor code, CUSTOMER CODE → customer code, BOTH → both).
import ApproverVendorView from "@/components/vendor/ApproverVendorView";
import { APPROVAL_LEVEL } from "@/services/approvalService";

export default function BudgetControllerVendorViewPage() {
  return (
    <ApproverVendorView
      title="VENDOR ADDITION FORM - APPROVER-3"
      level={APPROVAL_LEVEL.BUDGET_CONTROLLER}
      returnPath="/BudgetController"
    />
  );
}
