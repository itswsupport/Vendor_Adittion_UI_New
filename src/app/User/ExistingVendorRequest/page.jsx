"use client";

// Converted from user/user_exiting_vendor_list.jsp + js_exiting_vendor.jsp → vendorExitingList(1).
// The same list also opens under the User dashboard cards; this address is kept for bookmarks.
import PageTitle from "@/components/ui/common/PageTitle";
import SectionCard from "@/components/ui/common/SectionCard";
import { cardColor } from "@/components/ui/common/DashboardCard";
import ExistingVendorTable from "@/components/vendor/ExistingVendorTable";
import { PageError } from "@/components/vendor/PageState";
import { useMyRequests } from "@/hooks/useMyRequests";
import { VENDOR_STATUS } from "@/services/vendorRequestService";

export default function ExistingVendorRequestPage() {
  const { rows, loading, error, reload } = useMyRequests(VENDOR_STATUS.APPROVED);

  return (
    <div>
      <PageTitle title="APPROVED VENDOR LIST" />
      <SectionCard title="Approved Vendor List" color={cardColor("success")}>
        {error ? <PageError message={error} onRetry={reload} /> : <ExistingVendorTable rows={rows} loading={loading} />}
      </SectionCard>
    </div>
  );
}
