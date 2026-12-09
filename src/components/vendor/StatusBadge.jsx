import { STATUS_META } from "@/lib/vendorFields";

// PENDING / APPROVED / REJECTED badge — the TMS status badge colours and shape: 11px, NORMAL
// weight (no bold at all), soft background with darker text of the same colour.
export default function StatusBadge({ status, label }) {
  const meta = STATUS_META[Number(status)];
  const text = label || meta?.label || "NO ACTION";
  const cls = meta?.className || "bg-gray-100 text-gray-700";
  // Inline radius so table/global styles can't flatten the corners.
  return (
    <span
      className={`inline-block px-2 py-0.5 text-[11px] font-normal ${cls}`}
      style={{ borderRadius: 4 }}
    >
      {text}
    </span>
  );
}
