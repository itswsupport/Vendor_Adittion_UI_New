"use client";

// Converted from higher_auth/higher_auth_dashboard.jsp + js_higher_auth.jsp
import ApproverDashboard from "@/components/vendor/ApproverDashboard";
import { APPROVAL_LEVEL } from "@/services/approvalService";

export default function HigherAuthorityDashboardPage() {
  return (
    <ApproverDashboard
      title="APPROVER-2 DASHBOARD"
      level={APPROVAL_LEVEL.HIGHER_AUTHORITY}
      viewPath="/HigherAuthority/VendorView"
    />
  );
}
