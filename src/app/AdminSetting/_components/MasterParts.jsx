"use client";

import { Plus } from "lucide-react";
import SectionCard from "@/components/ui/common/SectionCard";

/** The sidebar blue, shared by the cards and each master's title bar. */
export const SIDEBAR_COLOR = "#3482AE";

export const labelCls = "text-sm font-semibold text-[#3482AE] uppercase block mb-1";
// Same box as SearchableSelect: 38px high, 14px text, grey border.
export const inputCls =
  "block w-full h-[38px] rounded-[4px] border border-gray-300 bg-white px-3 text-[14px] outline-none focus:border-[#3482AE] focus:ring-1 focus:ring-[#3482AE] disabled:bg-gray-100 disabled:text-gray-500";

/**
 * The list out of an API response.
 *   new backend: { success, message, data }
 *   old backend: { status_code, message, response }  (until every screen is moved over)
 */
export const unwrapList = (res) => {
  if (res?.success === true && Array.isArray(res.data)) return res.data;
  if (res?.status_code === 200 && Array.isArray(res.response)) return res.response;
  return [];
};

/** Trimmed, lower-cased — how names are compared for duplicates. */
export const norm = (v) => String(v ?? "").trim().toLowerCase();

/** Adds a 1-based sr_no to each row, for the SR. NO column. */
export const withSrNo = (rows) => rows.map((r, i) => ({ ...r, sr_no: i + 1 }));

/** The white ADD button on a master's title bar. */
function AddButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 rounded-[3px] bg-white px-3 py-1 text-[12px] font-semibold text-[#3482AE] hover:bg-[#eef4f8]"
    >
      <Plus className="w-4 h-4" />
      ADD
    </button>
  );
}

/**
 * A master's card: the shared SectionCard (same title bar, padding and spacing as every other
 * screen) with an optional ADD button on the bar. Filters and the table go inside.
 */
export function MasterCard({ title, onAdd, children }) {
  return (
    <SectionCard title={title} actions={onAdd ? <AddButton onClick={onAdd} /> : null}>
      {children}
    </SectionCard>
  );
}

/** SAVE / UPDATE + CANCEL row at the bottom of every master form. */
export function FormButtons({ saving, editing, onCancel }) {
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2 bg-[#3482AE] text-white text-sm font-semibold rounded-sm hover:bg-[#2a6d8f] disabled:opacity-50"
      >
        {saving ? "SAVING..." : editing ? "UPDATE" : "SAVE"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="px-5 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-sm hover:bg-gray-50"
      >
        CANCEL
      </button>
    </div>
  );
}

/**
 * Active / Inactive cell for a 1 / 0 status. A plain function returning a <span> (not a
 * component) so DataTable's Excel export can read the word out of it.
 */
export const statusCell = (value) => (
  <span className={value === 1 ? "text-green-700 font-semibold" : "text-red-600 font-semibold"}>
    {value === 1 ? "Active" : "Inactive"}
  </span>
);
