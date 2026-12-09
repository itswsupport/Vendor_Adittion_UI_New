"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { exitUrl } from "@/config/auth";
import { getDashboardPath } from "@/lib/permissions";

// Root: send a logged-in user to their dashboard, everyone else out to login / portal.
export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      window.location.href = exitUrl();
      return;
    }
    router.replace(getDashboardPath(user));
  }, [user, loading, router]);

  return (
    <div className="flex items-center justify-center h-full">
      <div className="w-12 h-12 border-4 border-[#3482AE] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
