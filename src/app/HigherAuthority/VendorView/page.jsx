"use client";

// Converted from higher_auth/higher_auth_vendor_form_view.jsp
import ApproverVendorView from "@/components/vendor/ApproverVendorView";
import { APPROVAL_LEVEL } from "@/services/approvalService";

export default function HigherAuthorityVendorViewPage() {
  return (
    <ApproverVendorView
      title="VENDOR ADDITION FORM - APPROVER-2"
      level={APPROVAL_LEVEL.HIGHER_AUTHORITY}
      returnPath="/HigherAuthority"
    />
  );
}
