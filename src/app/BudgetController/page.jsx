"use client";

// Converted from budget_controller/budget_controller_dashboard.jsp + js_budget_controller.jsp
// (the Pending / Approved / Rejected vendor lists; level 4 is the final approval).
import ApproverDashboard from "@/components/vendor/ApproverDashboard";
import { APPROVAL_LEVEL } from "@/services/approvalService";

export default function BudgetControllerDashboardPage() {
  return (
    <ApproverDashboard
      title="APPROVER-3 DASHBOARD"
      level={APPROVAL_LEVEL.BUDGET_CONTROLLER}
      viewPath="/BudgetController/VendorView"    />
  );
}
