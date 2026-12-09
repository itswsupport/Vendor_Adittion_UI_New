"use client";

// Converted from access_denied.jsp
import { ShieldX, ArrowLeftCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { redirectAfterLogout } from "@/config/auth";

export default function AccessDeniedPage() {
  const { user, logout } = useAuth();

  return (
    <div className="flex items-center justify-center h-full bg-[#f6f6f6] p-4">
      <div className="bg-white shadow-lg rounded px-10 py-12 text-center max-w-xl w-full">
        <ShieldX className="w-24 h-24 mx-auto text-red-500 mb-6" />
        <h1 className="text-xl font-bold text-gray-800 uppercase mb-3">Access Denied</h1>
        <p className="text-gray-500 text-sm mb-6">
          Please contact IT Support<br />(itswsupport@ruchagroup.com, 7722066395).
        </p>
        <button
          onClick={() => (user ? logout() : redirectAfterLogout())}
          className="inline-flex items-center gap-2 text-[#19B0D5] font-semibold text-sm hover:underline"
        >
          <ArrowLeftCircle className="w-5 h-5" /> BACK TO HOME
        </button>
      </div>
    </div>
  );
}
