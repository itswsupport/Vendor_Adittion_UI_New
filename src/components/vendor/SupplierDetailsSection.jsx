import CollapsibleCard from "@/components/ui/common/CollapsibleCard";
import DetailField from "./DetailField";
import { additionNo } from "@/lib/vendorFields";

/** "2. SUPPLIER DETAILS" — read-only view of a vendor request (vendorDetailsById). */
export default function SupplierDetailsSection({ vendor }) {
  const v = vendor || {};
  const gstYes = v.gstApplicable === "YES";
  return (
    <CollapsibleCard title="2. SUPPLIER DETAILS">
      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DetailField label="Vendor Addition No" value={additionNo(v)} />
        <DetailField label="Supplier Name" value={v.vendorName?.trim()} />
        <DetailField label="Supplier Email" value={v.vendorEmail} />
        {v.vendorCode && <DetailField label="Vendor Code" value={v.vendorCode} />}
        {v.customerCode && <DetailField label="Customer Code" value={v.customerCode} />}
        <DetailField label="Category" value={v.subCategoryList?.categoryMaster?.categoryName ?? v.categoryMasterList?.categoryName} />
        <DetailField label="Sub Category" value={v.subCategoryList?.subCategoryName} />
        <DetailField label="GST Applicable" value={v.gstApplicable} />
        {gstYes && <DetailField label="GST R1" value={v.vendorGstR1} />}
        {gstYes && <DetailField label="GST 3B" value={v.vendorGst3B} />}
        <DetailField label="Supplier Type" value={v.supplierType} />
        {/* No Status field here (removed from every view page). Remark is one column wide. */}
        <DetailField label="Remark" value={v.vendorRemark} />
      </div>
    </CollapsibleCard>
  );
}
