"use client";

// Converted from user/user_dashboard.jsp + js_user_dashboard.jsp
// Send Request / Pending / Rejected open their content below the cards (no page change).
import { useState } from "react";
import { Send } from "lucide-react";
import PageTitle from "@/components/ui/common/PageTitle";
import DashboardCard, { cardColor } from "@/components/ui/common/DashboardCard";
import SectionCard from "@/components/ui/common/SectionCard";
import MyRequestTable from "@/components/vendor/MyRequestTable";
import ExistingVendorTable from "@/components/vendor/ExistingVendorTable";
import SendRequestPanel from "@/components/vendor/SendRequestPanel";
import { PageError } from "@/components/vendor/PageState";
import { useMyRequests } from "@/hooks/useMyRequests";
import { VENDOR_STATUS } from "@/services/vendorRequestService";

export default function UserDashboardPage() {
  const pending = useMyRequests(VENDOR_STATUS.PENDING);
  const approved = useMyRequests(VENDOR_STATUS.APPROVED);
  const rejected = useMyRequests(VENDOR_STATUS.REJECTED);

  // Which panel shows under the cards: "send" | "pending" | "rejected" | "existing"
  const [view, setView] = useState("pending");

  // After a request is sent: refresh the counts and show it in the pending list.
  const handleSaved = () => {
    pending.reload();
    setView("pending");
  };

  // The list's title bar has the colour of its card (Pending = amber, Rejected = red).
  const list = (title, data, exportFileName, viewPath, variant) => (
    <SectionCard title={title} color={cardColor(variant)}>
      {data.error ? (
        <PageError message={data.error} onRetry={data.reload} />
      ) : (
        <MyRequestTable rows={data.rows} loading={data.loading} viewPath={viewPath} exportFileName={exportFileName} />
      )}
    </SectionCard>
  );

  return (
    <div>
      <PageTitle title="USER DASHBOARD" showBack={false} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <DashboardCard title="Send Request" icon={<Send className="w-6 h-6" />} variant="primary" onClick={() => setView("send")} />
        <DashboardCard title="Pending Request" counter={pending.rows.length} loading={pending.loading} variant="warning" onClick={() => setView("pending")} />
        <DashboardCard title="Rejected Request" counter={rejected.rows.length} loading={rejected.loading} variant="danger" onClick={() => setView("rejected")} />
        {/* Fully approved requests; an approved vendor can be edited and sent for approval again. */}
        <DashboardCard title="Approved Vendor List" counter={approved.rows.length} loading={approved.loading} variant="success" onClick={() => setView("existing")} />
      </div>

      {view === "send" && <SendRequestPanel onSaved={handleSaved} onCancel={() => setView("pending")} />}
      {view === "pending" && list("Pending List", pending, "Pending_Requests", undefined, "warning")}
      {/* Clicking a rejected request opens the edit / re-submit page, as in the JSP. */}
      {view === "rejected" && list("Rejected List", rejected, "Rejected_Requests", "/User/EditRequest", "danger")}
      {/* Approved requests (green, like its card). */}
      {view === "existing" && (
        <SectionCard title="Approved Vendor List" color={cardColor("success")}>
          {approved.error ? (
            <PageError message={approved.error} onRetry={approved.reload} />
          ) : (
            <ExistingVendorTable rows={approved.rows} loading={approved.loading} />
          )}
        </SectionCard>
      )}
    </div>
  );
}
