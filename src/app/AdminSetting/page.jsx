"use client";

import { useRouter } from "next/navigation";
import PageTitle from "@/components/ui/common/PageTitle";
import DashboardCard from "@/components/ui/common/DashboardCard";
import { MASTERS } from "./_components/masterRegistry";

/**
 * ADMIN SETTING — one card per master (same layout as the AMS Setting page).
 * Each card goes to /AdminSetting/<key>, a real address that can be bookmarked and backed
 * out of. Access to /AdminSetting/* is limited to ADMIN by ROUTE_ROLES in lib/permissions.js.
 */
export default function AdminSettingPage() {
  const router = useRouter();

  return (
    <div>
      <PageTitle title="ADMIN SETTING" showBack={false} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {MASTERS.map((m) => (
          <DashboardCard
            key={m.key}
            title={m.title}
            icon={m.icon}
            variant="primary"
            onClick={() => router.push(`/AdminSetting/${m.key}`)}
          />
        ))}
      </div>
    </div>
  );
}
