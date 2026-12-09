"use client";

import { useParams, useRouter } from "next/navigation";
import PageTitle from "@/components/ui/common/PageTitle";
import { findMaster } from "../_components/masterRegistry";

/** One Admin Setting master, picked by the URL segment: /AdminSetting/<key>. */
export default function AdminSettingMasterPage() {
  const { master: key } = useParams();
  const router = useRouter();
  const master = findMaster(key);

  if (!master) {
    return (
      <div>
        <PageTitle title="ADMIN SETTING" />
        <div className="mt-6 rounded-[3px] bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-[#3482AE]">No such master</p>
          <p className="mt-1 text-[12px] text-gray-500">&quot;{key}&quot; is not one of the Admin Setting masters.</p>
          <button
            type="button"
            onClick={() => router.push("/AdminSetting")}
            className="mt-4 rounded-sm bg-[#3482AE] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2a6d8f]"
          >
            BACK TO ADMIN SETTING
          </button>
        </div>
      </div>
    );
  }

  const { title, Panel } = master;

  return (
    // Outer gap comes from ProtectedLayout; title-to-content gap from PageTitle (same as every page).
    <div>
      <PageTitle title={title.toUpperCase()} />
      <Panel />
    </div>
  );
}
