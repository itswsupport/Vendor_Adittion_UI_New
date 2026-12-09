"use client";

import CollapsibleCard from "@/components/ui/common/CollapsibleCard";
import StatusBadge from "./StatusBadge";
import { formatDisplayDate } from "@/utils/dateUtils";

// Approved-vendor edits are action 12 ("RESUBMIT FOR APPROVAL"). Before that they were saved as
// -1 with this prefix in the comment; such old rows are shown as 12.
const OLD_EDIT_PREFIX = "EDIT OF APPROVED VENDOR:";

/**
 * "APPROVAL HISTORY" — one row per step, in a plain table that grows with the rows
 * (no paging, no export buttons, no toolbar), so the whole history is always visible.
 *
 * Reads both shapes of a step until every screen is on the new backend:
 *   old backend: { actionAuthority{employeeFname,employeeLname}, approvalActionAutho,
 *                  approvalActionDate, approvalActionTime, approvalComment, approvalAction }
 *   new backend: { approverName, approverCode, actionDate, actionTime, comment, action }
 */
export default function ApprovalHistoryTable({ actions = [], title = "4. APPROVAL HISTORY" }) {
  // A level skipped because nobody is set in Login Access is not shown (status 4 rows written
  // by an earlier version are hidden): the history goes straight to the next approver.
  const rows = actions.filter((a) => Number(a.action ?? a.approvalAction) !== 4).map((a, i) => {
    const name =
      a.approverName ||
      [a.actionAuthority?.employeeFname, a.actionAuthority?.employeeLname].filter(Boolean).join(" ").trim() ||
      String(a.approverCode ?? a.approvalActionAutho ?? "");
    const date = a.actionDate ?? a.approvalActionDate;
    const time = a.actionTime ?? a.approvalActionTime;
    let comment = (a.comment ?? a.approvalComment) || "No Action";
    let status = a.action ?? a.approvalAction;
    // An edit saved before status 12 existed (-1 + this prefix) is shown as 12 too.
    if (String(status) === "-1" && comment.startsWith(OLD_EDIT_PREFIX)) {
      status = 12;
      comment = comment.slice(OLD_EDIT_PREFIX.length).trim() || "No Action";
    }
    return {
      id: a.id ?? i,
      approverName: name,
      actionDateTime: date ? `${formatDisplayDate(date)} ${time || ""}`.trim() : "No Action",
      comment,
      status,
    };
  });

  const th = "px-4 py-3 text-left text-[12px] font-bold uppercase text-white whitespace-nowrap";
  const td = "px-4 py-3 text-[12px] text-gray-700 align-middle";

  return (
    <CollapsibleCard title={title}>
      <div className="p-3">
        <div className="overflow-x-auto border border-gray-200 rounded">
          <table className="w-full border-collapse">
            <thead className="bg-[#3482AE]">
              <tr>
                <th className={th} style={{ width: 80 }}>Sr. No</th>
                <th className={th}>Approver Name</th>
                <th className={th}>Approver Date/Time</th>
                <th className={th}>Approver Comment</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`${td} text-center text-gray-500`}>No approval history.</td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={r.id} className="border-t border-gray-200 hover:bg-gray-50">
                    <td className={td}>{i + 1}</td>
                    <td className={`${td} uppercase`}>{r.approverName}</td>
                    <td className={td}>{r.actionDateTime}</td>
                    <td className={`${td} uppercase break-words`}>{r.comment}</td>
                    <td className={td}><StatusBadge status={r.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </CollapsibleCard>
  );
}
