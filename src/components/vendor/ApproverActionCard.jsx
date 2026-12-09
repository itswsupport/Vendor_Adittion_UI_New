"use client";

// The approver's decision form (the "frm_ct_approve_action" card of ct_vendor_form_view.jsp):
// Approve / Reject + Comment (required, as in the JSP). At the final level (Budget Controller)
// it also asks for the Vendor Code / Customer Code the supplier type needs.
import { useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import CollapsibleCard from "@/components/ui/common/CollapsibleCard";
import { useAuth } from "@/context/AuthContext";
import { APPROVAL_LEVEL, decideRequest } from "@/services/approvalService";
import { Field, inputClass } from "./FormControls";
import { additionNo } from "@/lib/vendorFields";

// Approver's comment: at most 500 characters (same as the Remark on the request form).
const COMMENT_MAX = 500;

/**
 * vendor     : the request (legacy shape from useVendorDetails)
 * level      : the approver's level (APPROVAL_LEVEL.*)
 * returnPath : dashboard to go back to after a decision
 */
export default function ApproverActionCard({ vendor, level, returnPath }) {
  const router = useRouter();
  const { user } = useAuth();
  // Dynamic flow: this approval is final when no level AFTER this one has an approver in Login
  // Access (levels without one are skipped). Older backend without the list: Approver-3 is final.
  const levels = vendor.approvalLevels;
  const isFinal = Array.isArray(levels) && levels.length
    ? !levels.some((l) => l > level)
    : level === APPROVAL_LEVEL.BUDGET_CONTROLLER;
  const type = (vendor.supplierType || "").trim();
  const needsVendorCode = isFinal && (type === "VENDOR" || type === "BOTH");
  const needsCustomerCode = isFinal && (type === "CUSTOMER CODE" || type === "BOTH");

  const [decision, setDecision] = useState("APPROVE");
  const [comment, setComment] = useState("");
  // An approved vendor edited later comes back with its codes: filled in, can be kept or changed.
  const [vendorCode, setVendorCode] = useState(vendor?.vendorCode ?? "");
  const [customerCode, setCustomerCode] = useState(vendor?.customerCode ?? "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e = {};
    if (!comment.trim()) e.comment = "Please Enter Comment.";
    else if (comment.trim().length > COMMENT_MAX) e.comment = `Comment can be at most ${COMMENT_MAX} characters.`;
    if (decision === "APPROVE" && needsVendorCode) {
      if (!vendorCode.trim()) e.vendorCode = "Please Enter Vendor Code.";
      // An approved vendor edited later may bring back an old code with letters in it.
      else if (!/^\d+$/.test(vendorCode.trim())) e.vendorCode = "Vendor Code must contain numbers only.";
    }
    if (decision === "APPROVE" && needsCustomerCode) {
      if (!customerCode.trim()) e.customerCode = "Please Enter Customer Code.";
      else if (!/^\d+$/.test(customerCode.trim())) e.customerCode = "Customer Code must contain numbers only.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    const confirm = await Swal.fire({
      icon: "question",
      title: decision === "APPROVE" ? "Approve this request?" : "Reject this request?",
      text: `Vendor Addition No. ${additionNo(vendor)} —${String(vendor.vendorName || "").trim()}`,
      showCancelButton: true,
      confirmButtonText: decision === "APPROVE" ? "Yes, Approve" : "Yes, Reject",
      confirmButtonColor: decision === "APPROVE" ? "#16a34a" : "#dc2626",
    });
    if (!confirm.isConfirmed) return;

    setSaving(true);
    try {
      const res = await decideRequest(vendor.id, {
        approverCode: Number(user?.global_emp_code),
        level,
        decision,
        comment: comment.trim(),
        vendorCode: needsVendorCode ? vendorCode.trim() : null,
        customerCode: needsCustomerCode ? customerCode.trim() : null,
        // Lets the backend refuse (nothing saved) if Login Access (the approval flow) changed after
        // this page was opened, so the Vendor Code is never lost or skipped.
        finalStep: decision === "APPROVE" ? isFinal : null,
      });
      if (res?.success) {
        await Swal.fire({
          // A short fixed message, not the backend's long one ("… It has moved to Approver-3.").
          position: "center", icon: "success",
          title: decision === "APPROVE" ? "Approved successfully" : "Rejected successfully",
          width: 420, padding: "1.5rem",
          showConfirmButton: false, timer: 2500, timerProgressBar: true,
        });
        router.push(returnPath);
      } else if (/approval flow of this (request|category) was changed/i.test(res?.message || "")) {
        // Nothing was saved. Reload so the form matches the new flow (Vendor Code boxes shown / hidden).
        await Swal.fire({ icon: "warning", title: "Approval flow changed", text: res.message, confirmButtonText: "Reload" });
        window.location.reload();
      } else {
        Swal.fire({ icon: "error", title: "Could not save the decision.", text: res?.message || "Something went wrong." });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Something went wrong.", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <CollapsibleCard title="ACTION">
      <form onSubmit={submit} noValidate className="p-4 space-y-4">
        <Field label="Action" required>
          <div className="flex gap-6 text-sm">
            {[
              { v: "APPROVE", label: "Approve", cls: "accent-green-600" },
              { v: "REJECT", label: "Reject", cls: "accent-red-600" },
            ].map((o) => (
              <label key={o.v} className="inline-flex items-center gap-2 cursor-pointer font-semibold uppercase">
                <input type="radio" name="decision" value={o.v} checked={decision === o.v}
                  onChange={() => setDecision(o.v)} className={`w-4 h-4 ${o.cls}`} />
                {o.label}
              </label>
            ))}
          </div>
        </Field>

        {/* Same grid and field size as Supplier Type on the request form: Vendor Code / Customer
            Code (final approver only) and Comment side by side, each one column, one line high. */}
        {/* 85% wide on larger screens: each field 15% narrower than a full grid column. */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:w-[85%]">
          {decision === "APPROVE" && needsVendorCode && (
            <Field label="Vendor Code" required error={errors.vendorCode}>
              {/* Numbers only: anything else typed or pasted is dropped as it comes in. */}
              <input value={vendorCode} maxLength={200} placeholder="Enter Vendor Code"
                inputMode="numeric" pattern="[0-9]*"
                onChange={(e) => { setVendorCode(e.target.value.replace(/\D/g, "")); setErrors((x) => ({ ...x, vendorCode: undefined })); }}
                className={inputClass(errors.vendorCode)} />
            </Field>
          )}
          {decision === "APPROVE" && needsCustomerCode && (
            <Field label="Customer Code" required error={errors.customerCode}>
              <input value={customerCode} maxLength={200} placeholder="Enter Customer Code"
                inputMode="numeric" pattern="[0-9]*"
                onChange={(e) => { setCustomerCode(e.target.value.replace(/\D/g, "")); setErrors((x) => ({ ...x, customerCode: undefined })); }}
                className={inputClass(errors.customerCode)} />
            </Field>
          )}
          <Field label="Comment" required error={errors.comment}>
            {/* At most 500 characters, as the Remark on the request form. */}
            <textarea rows={1} value={comment} maxLength={COMMENT_MAX} placeholder="Enter Comment"
              onChange={(e) => { setComment(e.target.value.slice(0, COMMENT_MAX)); setErrors((x) => ({ ...x, comment: undefined })); }}
              className={`${inputClass(errors.comment)} block resize-none leading-5`} />
            <p className={`mt-1 text-right text-[11px] ${comment.length >= COMMENT_MAX ? "text-red-600" : "text-gray-400"}`}>
              {comment.length}/{COMMENT_MAX}
            </p>
          </Field>
        </div>

        <div className="flex justify-center gap-3">
          <button type="submit" disabled={saving}
            className={`text-white px-8 py-2 rounded text-sm font-semibold uppercase disabled:opacity-50 ${
              decision === "APPROVE" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
            }`}>
            {saving ? "PROCESSING..." : decision === "APPROVE" ? "APPROVE" : "REJECT"}
          </button>
          <button type="button" disabled={saving} onClick={() => router.push(returnPath)}
            className="bg-gray-500 text-white px-8 py-2 rounded text-sm font-semibold uppercase hover:bg-gray-600 disabled:opacity-50">
            CANCEL
          </button>
        </div>
      </form>
    </CollapsibleCard>
  );
}
