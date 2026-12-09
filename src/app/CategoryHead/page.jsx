"use client";

// Converted from category_head/category_head_dashboard.jsp + js_category_head.jsp
import ApproverDashboard from "@/components/vendor/ApproverDashboard";
import { APPROVAL_LEVEL } from "@/services/approvalService";

export default function CategoryHeadDashboardPage() {
  return (
    <ApproverDashboard
      title="APPROVER-1 DASHBOARD"
      level={APPROVAL_LEVEL.CATEGORY_HEAD}
      viewPath="/CategoryHead/VendorView"    />
  );
}
