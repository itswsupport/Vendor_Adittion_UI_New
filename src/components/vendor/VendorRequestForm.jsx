"use client";

// Supplier details + attachments form, shared by:
//   mode="new"  -> User dashboard, Send Request card (vendor_req_form.jsp, employeeReq/save)
//   mode="edit" -> /User/EditRequest   (user_reject_vendor_view.jsp, employeeReq/update)
//                  and /User/ExistingVendorView "Request Edit" (approved vendor, editApproved)
// Validation rules are the ones from js_user_send_request.jsp.
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import CollapsibleCard from "@/components/ui/common/CollapsibleCard";
import { useAuth } from "@/context/AuthContext";
import { getCategoryList, getSubCategoryById } from "@/services/masterService";
import { getNextAdditionNo, sendVendorRequest, updateVendorRequest } from "@/services/vendorRequestService";
import {
  ATTACHMENTS, SUPPLIER_TYPES, isAttachmentVisible, isTooLarge, MAX_FILE_MB, hasFile, unwrap, additionNo,
} from "@/lib/vendorFields";
import { Field, FileField, GstMonthSelect, inputClass } from "./FormControls";
import CommentField from "@/components/ui/common/CommentField";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Remark: at most 500 characters (the backend refuses more too).
const REMARK_MAX = 500;

function initialValues(vendor) {
  if (!vendor) {
    return {
      vendorName: "", vendorEmail: "", categoryId: "", subCategoryId: "",
      gstApplicable: "YES", supplierType: "", gstR1: "", gst3B: "", remark: "",
    };
  }
  return {
    vendorName: (vendor.vendorName || "").trim(),
    vendorEmail: vendor.vendorEmail || "",
    categoryId: String(vendor.categoryMasterList?.id ?? vendor.vendorCategory ?? ""),
    subCategoryId: String(vendor.vendorSubCategory ?? ""),
    gstApplicable: vendor.gstApplicable === "NO" ? "NO" : "YES",
    supplierType: vendor.supplierType || "",
    gstR1: vendor.vendorGstR1 || "",
    gst3B: vendor.vendorGst3B || "",
    remark: vendor.vendorRemark || "",
    resubmitComment: "", // re-submit only: why it is sent again (saved in the approval history)
  };
}

// onSaved / onCancel: optional; when given they replace the default navigation
// (used when the form is shown inside the User dashboard).
// editApproved: an APPROVED vendor edited later (Approved Vendor List → Request Edit). Same
// re-submit call; it goes through the approvers set in Login Access again. Only the labels differ.
// afterAttachments: shown right below "3. ATTACHMENT" (the approval history in edit mode).
export default function VendorRequestForm({ mode = "new", vendor = null, onSaved, onCancel, editApproved = false, afterAttachments = null }) {
  const isEdit = mode === "edit";
  const reasonLabel = editApproved ? "Edit Reason" : "Re-submit Reason";
  const router = useRouter();
  const { user } = useAuth();

  const [values, setValues] = useState(() => initialValues(vendor));
  const [files, setFiles] = useState({});
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Categories (new requests only — the category cannot be changed on re-submit).
  useEffect(() => {
    if (isEdit) return;
    getCategoryList()
      .then((res) => setCategories(unwrap(res) || []))
      .catch(() => Swal.fire("Error", "Could not load categories.", "error"));
  }, [isEdit]);

  // Sub-categories follow the selected category.
  useEffect(() => {
    if (!values.categoryId) {
      setSubCategories([]);
      return;
    }
    getSubCategoryById(values.categoryId)
      .then((res) => setSubCategories(unwrap(res) || []))
      .catch(() => setSubCategories([]));
  }, [values.categoryId]);

  // New request: the Vendor Addition Ref. No. it will get (VA26CA001), shown once a category and
  // sub category are picked. A preview — the number is given on SUBMIT.
  const [refNo, setRefNo] = useState("");
  useEffect(() => {
    if (isEdit || !values.categoryId || !values.subCategoryId) {
      setRefNo("");
      return;
    }
    let live = true;
    setRefNo("…");
    getNextAdditionNo(values.categoryId)
      .then((res) => live && setRefNo(res?.success ? String(unwrap(res) ?? "") : ""))
      .catch(() => live && setRefNo(""));
    return () => { live = false; };
  }, [isEdit, values.categoryId, values.subCategoryId]);

  const visibility = { gstApplicable: values.gstApplicable, categoryId: values.categoryId };
  const visibleAttachments = useMemo(
    () => ATTACHMENTS.filter((a) => isAttachmentVisible(a, visibility)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values.gstApplicable, values.categoryId]
  );

  const set = (name, value) => {
    setValues((v) => {
      const next = { ...v, [name]: value };
      if (name === "categoryId") next.subCategoryId = "";
      // Switching to non-GST clears the GST months (showGSTApplicable in the JSP).
      if (name === "gstApplicable" && value === "NO") {
        next.gstR1 = "";
        next.gst3B = "";
      }
      return next;
    });
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const setFile = (key, file) => {
    setFiles((f) => ({ ...f, [key]: file }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // The same part name for send and re-submit (new backend DocumentType key).
  const fileKey = (a) => a.key;

  // Edit / re-submit only: this document is already on the server (not replaced = kept).
  const hasExistingFile = (a) => isEdit && hasFile(vendor?.[a.field]);

  const validate = () => {
    const e = {};
    if (!values.vendorName.trim()) e.vendorName = "Please Enter Supplier Name.";
    if (!values.vendorEmail.trim()) e.vendorEmail = "Please Enter Supplier Email ID.";
    else if (!EMAIL_RE.test(values.vendorEmail.trim())) e.vendorEmail = "Please enter a valid email address.";
    if (!isEdit && !values.categoryId) e.categoryId = "Please Select Category.";
    if (!values.subCategoryId) e.subCategoryId = "Please Select Sub Category.";
    if (!isEdit && !values.supplierType) e.supplierType = "Please Select Supplier Type.";
    if (!values.remark.trim()) e.remark = "Please Enter Remark.";
    else if (values.remark.trim().length > REMARK_MAX) e.remark = `Remark can be at most ${REMARK_MAX} characters.`;
    if (isEdit && !values.resubmitComment.trim()) e.resubmitComment = `Please Enter ${reasonLabel}.`;
    if (values.gstApplicable === "YES") {
      if (!values.gstR1) e.gstR1 = "Please Select GST R1 Date.";
      if (!values.gst3B) e.gst3B = "Please Select GST 3B Date.";
    }

    // Every required document shown must be attached: a new file chosen now, or (on edit /
    // re-submit) a file already on the server. E.g. GST changed YES -> NO on edit makes the
    // Non GST Declaration required, and there is no old file for it.
    for (const a of visibleAttachments) {
      const key = fileKey(a);
      const f = files[key];
      if (f && isTooLarge(f)) e[key] = `${a.label}: file size limit is up to ${MAX_FILE_MB} MB.`;
      else if (a.required && !f && !hasExistingFile(a)) e[key] = `Please Select ${a.label}.`;
    }
    setErrors(e);
    // The messages in form order, so the popup can list exactly what is missing.
    return Object.values(e);
  };

  const buildFormData = () => {
    // New backend: POST /vendor-requests (VendorRequestForm) or /vendor-requests/{id}/resubmit
    // (VendorResubmitForm). Date, time and status are stamped by the server.
    const fd = new FormData();
    fd.append("vendorName", values.vendorName.trim());
    fd.append("vendorEmail", values.vendorEmail.trim());
    if (!isEdit) fd.append("categoryId", values.categoryId);
    fd.append("subCategoryId", values.subCategoryId);
    fd.append("gstApplicable", values.gstApplicable);
    fd.append("supplierType", values.supplierType);
    fd.append("gstR1", values.gstApplicable === "YES" ? values.gstR1 : "");
    fd.append("gst3B", values.gstApplicable === "YES" ? values.gst3B : "");
    fd.append("remark", values.remark.trim());
    if (!isEdit) fd.append("requestedBy", user?.global_emp_code ?? "");
    if (isEdit) fd.append("resubmitComment", values.resubmitComment.trim());

    // Only the attachments chosen (and shown) are sent; on re-submit the rest stay as they are.
    for (const a of ATTACHMENTS) {
      const key = fileKey(a);
      const f = isAttachmentVisible(a, visibility) ? files[key] : null;
      if (f) fd.append(key, f);
    }
    return fd;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const problems = validate();
    if (problems.length) {
      // List each empty / invalid field and document (our own fixed messages, safe as HTML).
      const items = problems.map((m) => `<li style="margin:4px 0">${m}</li>`).join("");
      Swal.fire({
        icon: "warning",
        title: "Please fill all required fields",
        html: `<ul style="text-align:left;list-style:disc;padding-left:22px;font-size:14px;color:#b91c1c">${items}</ul>`,
        confirmButtonText: "OK",
        confirmButtonColor: "#3482AE",
      });
      return;
    }
    setSubmitting(true);
    try {
      const fd = buildFormData();
      const res = isEdit ? await updateVendorRequest(vendor.id, fd) : await sendVendorRequest(fd);
      if (res?.success) {
        const no = res.data?.id ? `Vendor Addition No. ${additionNo(res.data)}` : undefined;
        await Swal.fire({ icon: "success", title: res.message || "Saved", text: no, timer: 7000 });
        // Both go to the pending list: a re-submitted request is pending again.
        // On the User dashboard the form is shown inline, so the dashboard handles it.
        if (onSaved) onSaved(res);
        else router.push("/User"); // dashboard opens on the Pending list
      } else {
        // The backend's own reason, e.g. "Reporting level is not set for category …".
        Swal.fire({ icon: "error", title: "Could not send the request.", text: res?.message || "Something went wrong." });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Something went wrong.", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <CollapsibleCard title="2. SUPPLIER DETAILS">
        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isEdit && (
            <Field label="Vendor Addition No">
              <input value={additionNo(vendor)} disabled className={inputClass()} />
            </Field>
          )}
          <Field label="Supplier Name" required error={errors.vendorName}>
            <input value={values.vendorName} maxLength={255} onChange={(e) => set("vendorName", e.target.value)} className={inputClass(errors.vendorName)} />
          </Field>
          <Field label="Supplier Email" required error={errors.vendorEmail}>
            {/* 50: the database column size (the backend refuses more). */}
            <input type="email" value={values.vendorEmail} maxLength={50} onChange={(e) => set("vendorEmail", e.target.value)} className={inputClass(errors.vendorEmail)} />
          </Field>

          {isEdit && vendor.vendorCode && (
            <Field label="Vendor Code"><input value={vendor.vendorCode} disabled className={inputClass()} /></Field>
          )}
          {isEdit && vendor.customerCode && (
            <Field label="Customer Code"><input value={vendor.customerCode} disabled className={inputClass()} /></Field>
          )}

          <Field label="Category" required={!isEdit} error={errors.categoryId}>
            {isEdit ? (
              <input
                value={vendor.subCategoryList?.categoryMaster?.categoryName ?? vendor.categoryMasterList?.categoryName ?? ""}
                disabled
                className={inputClass()}
              />
            ) : (
              <select value={values.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputClass(errors.categoryId)}>
                <option value="">Select Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name ?? c.categoryName}</option>)}
              </select>
            )}
          </Field>
          <Field label="Sub Category" required error={errors.subCategoryId}>
            <select value={values.subCategoryId} onChange={(e) => set("subCategoryId", e.target.value)} className={inputClass(errors.subCategoryId)}>
              <option value="">Select Sub Category</option>
              {subCategories.map((s) => <option key={s.id} value={s.id}>{s.name ?? s.subCategoryName}</option>)}
            </select>
          </Field>
          {/* New request: always right after Sub Category; the number fills in once Category +
              Sub Category are picked. */}
          {!isEdit && (
            <Field label="Vendor Addition Ref. No">
              <input
                value={values.categoryId && values.subCategoryId ? refNo || "Could not load the number" : ""}
                placeholder="Select Category & Sub Category"
                disabled
                className={inputClass()}
                title="Given when the request is submitted"
              />
            </Field>
          )}
          <Field label="GST Applicable" required>
            <select value={values.gstApplicable} onChange={(e) => set("gstApplicable", e.target.value)} className={inputClass()}>
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </Field>
          <Field label="Supplier Type" required={!isEdit} error={errors.supplierType}>
            <select value={values.supplierType} onChange={(e) => set("supplierType", e.target.value)} className={inputClass(errors.supplierType)}>
              <option value="">Select Supplier Type</option>
              {SUPPLIER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>

          {values.gstApplicable === "YES" && (
            <>
              <Field label="GST R1" required error={errors.gstR1}>
                <GstMonthSelect value={values.gstR1} onChange={(v) => set("gstR1", v)} error={errors.gstR1} />
              </Field>
              <Field label="GST 3B" required error={errors.gst3B}>
                <GstMonthSelect value={values.gst3B} onChange={(v) => set("gst3B", v)} error={errors.gst3B} />
              </Field>
            </>
          )}

          {/* One column and one line high — the same size as Supplier Type (long text scrolls inside). */}
          <Field label="Remark" required error={errors.remark}>
            <textarea
              rows={1}
              maxLength={REMARK_MAX}
              value={values.remark}
              onChange={(e) => set("remark", e.target.value.slice(0, REMARK_MAX))}
              className={`${inputClass(errors.remark)} block resize-none leading-5`}
            />
            <p className={`mt-1 text-right text-[11px] ${values.remark.length >= REMARK_MAX ? "text-red-600" : "text-gray-400"}`}>
              {values.remark.length}/{REMARK_MAX}
            </p>
          </Field>
        </div>
      </CollapsibleCard>

      <CollapsibleCard title="3. ATTACHMENT">
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleAttachments.map((a) => {
            const key = fileKey(a);
            return (
              <FileField
                key={key}
                attachment={a}
                file={files[key]}
                onChange={(f) => setFile(key, f)}
                error={errors[key]}
                required={a.required && !hasExistingFile(a)}
                existingPath={isEdit ? vendor[a.field] : null}
                vendorId={vendor?.id}
              />
            );
          })}
        </div>
        {isEdit && (
          <p className="px-4 pb-4 text-xs text-gray-500">Choose a file only for the attachments you want to replace.</p>
        )}
      </CollapsibleCard>

      {afterAttachments}

      {/* Re-submit only: the employee's reason, saved as the comment of the RE-SUBMITTED
          row in the approval history. Mandatory. */}
      {isEdit && (
        <CollapsibleCard title={`${afterAttachments ? 5 : 4}. ${reasonLabel.toUpperCase()}`}>
          {/* Same size as the Remark box: one grid column wide, one line high (long text scrolls inside). */}
          <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label={reasonLabel} required error={errors.resubmitComment}>
              <CommentField
                value={values.resubmitComment}
                onChange={(v) => set("resubmitComment", v)}
                rows={1}
                placeholder={editApproved ? "What changed and why" : "What you corrected and why"}
                className={`block resize-none leading-5 ${errors.resubmitComment ? "border-red-500" : ""}`}
              />
            </Field>
          </div>
        </CollapsibleCard>
      )}

      <div className="flex justify-center gap-3 mb-4">
        <button
          type="submit"
          disabled={submitting}
          className="bg-[#3482AE] text-white px-8 py-2 rounded text-sm font-semibold uppercase hover:bg-[#2a6d8f] disabled:opacity-50"
        >
          {submitting ? "PROCESSING..." : editApproved ? "RESUBMIT FOR APPROVAL" : isEdit ? "RE-SUBMIT" : "SUBMIT"}
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => (onCancel ? onCancel() : router.back())}
          className="bg-gray-500 text-white px-8 py-2 rounded text-sm font-semibold uppercase hover:bg-gray-600 disabled:opacity-50"
        >
          CANCEL
        </button>
      </div>
    </form>
  );
}
