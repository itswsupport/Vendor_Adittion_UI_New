"use client";

// Converted from category_head/ct_vendor_form_view.jsp (vendorDetailsById + insertCtApproveAction)
import ApproverVendorView from "@/components/vendor/ApproverVendorView";
import { APPROVAL_LEVEL } from "@/services/approvalService";

export default function CategoryHeadVendorViewPage() {
  return (
    <ApproverVendorView
      title="VENDOR ADDITION FORM - APPROVER-1"
      level={APPROVAL_LEVEL.CATEGORY_HEAD}
      returnPath="/CategoryHead"
    />
  );
}
