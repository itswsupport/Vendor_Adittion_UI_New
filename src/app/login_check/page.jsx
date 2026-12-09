"use client";

// Portal hand-off — converted from login_check.jsp.
// The REPL portal opens  /vas/login_check/?emp_code=<code>  and this page logs the user in
// with the same fixed placeholder password the JSP used, then routes by role.
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { PORTAL_DASHBOARD_URL, PORTAL_LOGIN_PASS } from "@/config/auth";

function LoginCheck() {
  const { login, logoutSilent, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const started = useRef(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (loading || started.current) return;
    started.current = true;

    const empCode = params.get("emp_code");
    if (!empCode) {
      window.location.href = PORTAL_DASHBOARD_URL;
      return;
    }

    (async () => {
      try {
        // Drop any previous session so the portal user always wins.
        await logoutSilent();
        await login(empCode, PORTAL_LOGIN_PASS);
      } catch (err) {
        if (err.code === "UNAUTHORISED") router.replace("/access-denied");
        else setError(err.message || "User Not Found.");
      }
    })();
  }, [loading, params, login, logoutSilent, router]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <div className="max-w-lg w-full bg-white border border-red-300 rounded shadow p-6">
          <h2 className="text-lg font-semibold text-red-700 mb-2">Login failed</h2>
          <p className="text-sm text-gray-800 mb-4">{error}</p>
          <button
            onClick={() => { window.location.href = PORTAL_DASHBOARD_URL; }}
            className="px-4 py-2 bg-[#3482AE] text-white text-sm rounded hover:bg-[#2a6b8e]"
          >
            Go to portal
          </button>
        </div>
      </div>
    );
  }

  return <Spinner />;
}

const Spinner = () => (
  <div className="flex items-center justify-center h-full">
    <div className="w-12 h-12 border-4 border-[#3482AE] border-t-transparent rounded-full animate-spin" />
  </div>
);

export default function LoginCheckPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <LoginCheck />
    </Suspense>
  );
}
