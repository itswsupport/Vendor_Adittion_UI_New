"use client";

// An approver's dashboard: Pending / Approved / Rejected count cards, and the list of the
// selected card in the shared DataTable. Converted from category_head/category_head_dashboard.jsp
// + js_category_head.jsp; the same screen serves every approval level (pass `level`).
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ViewIdButton from "./ViewIdButton";
import { additionNo } from "@/lib/vendorFields";
import PageTitle from "@/components/ui/common/PageTitle";
import DashboardCard, { cardColor } from "@/components/ui/common/DashboardCard";
import DataTable from "@/components/ui/common/DataTable";
import SectionCard from "@/components/ui/common/SectionCard";
import { PageError } from "./PageState";
import { useAuth } from "@/context/AuthContext";
import { buildUrl } from "@/lib/urlCrypto";
import { flattenRequest, unwrap } from "@/lib/vendorFields";
import { getApprovalList } from "@/services/approvalService";

const TABS = [
  { status: 0, title: "Pending Vendor List", variant: "warning" },
  { status: 1, title: "Approved Vendor List", variant: "success" },
  { status: 2, title: "Rejected Vendor List", variant: "danger" },
];

const STATUS_LABEL = { 0: "PENDING", 1: "APPROVED", 2: "REJECTED" };

/**
 * title    : page title, e.g. "CATEGORY HEAD DASHBOARD"
 * level    : approval level (APPROVAL_LEVEL.*)
 * viewPath : page that opens one request, e.g. "/CategoryHead/VendorView"
 * The selected card has no outline ring (removed for every approver).
 */
export default function ApproverDashboard({ title, level, viewPath }) {
  const router = useRouter();
  const { user } = useAuth();
  const empCode = user?.global_emp_code;

  const [active, setActive] = useState(0);
  const [lists, setLists] = useState({ 0: [], 1: [], 2: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // All three lists load together so every tab shows its count straight away.
  const load = useCallback(async () => {
    if (!empCode) return;
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        TABS.map((t) => getApprovalList(empCode, level, t.status).then((res) => (unwrap(res) || []).map(flattenRequest)))
      );
      setLists({ 0: results[0], 1: results[1], 2: results[2] });
    } catch (err) {
      setError(err.message || "Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, [empCode, level]);

  useEffect(() => { load(); }, [load]);

  const tab = TABS.find((t) => t.status === active);

  const columns = [
    {
      // Shows (and sorts / searches / exports) VACACA26001; the id still opens the page.
      key: "vendorAdditionNo",
      label: "VENDOR ADDITION NO.",
      width: 150,
      render: (row) => (
        <ViewIdButton id={additionNo(row)} onClick={() => router.push(buildUrl(viewPath, { id: row.id }))} />
      ),
    },
    { key: "requesterCode", label: "EMP CODE" },
    { key: "requesterName", label: "EMP NAME" },
    { key: "plantCode", label: "PLANT" },
    { key: "deptName", label: "DEPARTMENT" },
    { key: "vendorName", label: "SUPPLIER NAME" },
    { key: "categoryName", label: "CATEGORY" },
    // The tab decides the badge, as in the JSP (each list holds this approver's own decision).
    // Plain text (no coloured badge) — the cards above already carry the colour.
    { key: "tabStatus", label: "STATUS", render: () => STATUS_LABEL[active] },
  ];

  return (
    <div>
      <PageTitle title={title} showBack={false} />

      {/* Pending / Approved / Rejected cards (same style as the User dashboard); click to switch the list */}
      {/* Three cards side by side; they only stack when the screen is too narrow for three. */}
      <div
        className="grid gap-4 mb-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}
      >
        {TABS.map((t) => (
          <DashboardCard
            key={t.status}
            title={t.title.replace(" List", "")}
            counter={lists[t.status].length}
            loading={loading}
            variant={t.variant}
            onClick={() => setActive(t.status)}
          />
        ))}
      </div>

      {/* List of the selected card */}
      {/* Title bar in the colour of the selected card (Pending amber / Approved green / Rejected red). */}
      <SectionCard title={tab.title} color={cardColor(tab.variant)}>
        {error ? (
          <PageError message={error} onRetry={load} />
        ) : (
          <DataTable
            key={active}
            data={lists[active]}
            columns={columns}
            loading={loading}
            reportTitle={`${title} - ${tab.title}`}
          />
        )}
      </SectionCard>
    </div>
  );
}
