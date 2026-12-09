import { Eye } from "lucide-react";

// The teal "👁 1280" button in the ID column of every vendor list.
// Styled inline (not with Tailwind classes) so the table and global CSS can't
// stretch it to the row height, square its corners or change its font.
const BASE = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  alignSelf: "center",
  // Same width for every ID: digits in this font differ in width ("1" is narrow),
  // so 1177 would otherwise be shorter than 1280.
  minWidth: 64,
  fontVariantNumeric: "tabular-nums",
  gap: 4,
  height: "auto",
  // Shape of the TMS ID badge (badge-srno): 1px 8px, 4px corners.
  padding: "1px 8px",
  borderRadius: 4,
  border: "none",
  fontSize: 12,
  fontWeight: 400,
  lineHeight: 1.2,
  color: "#fff",
  cursor: "pointer",
  whiteSpace: "nowrap",
};

export default function ViewIdButton({ id, onClick }) {
  return (
    <button
      type="button"
      title="View"
      onClick={onClick}
      style={BASE}
      className="bg-[#17a2b8] hover:bg-[#138496]"
    >
      <Eye style={{ width: 12, height: 12 }} /> {id}
    </button>
  );
}
