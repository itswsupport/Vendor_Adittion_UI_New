"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import ScrollFooter from "@/components/ScrollFooter";
import { HelpCircle, LogOut } from "lucide-react";
import { redirectUnauthenticated } from "@/config/auth";
import { BASE_PATH } from "@/config/api";
import { canAccessRoute } from "@/lib/permissions";

// Pages that render without a logged-in user and without the sidebar/header.
const PUBLIC_ROUTES = ["/", "/Login", "/login_check", "/access-denied"];
const isPublic = (p) => PUBLIC_ROUTES.some((r) => p === r || p === r + "/");

export default function ProtectedLayout({ children }) {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const publicPage = isPublic(pathname);
  const allowed = !user || canAccessRoute(user, pathname);

  useEffect(() => {
    if (loading) return;
    if (!user && !publicPage) redirectUnauthenticated(router);
    else if (user && !allowed) router.replace("/access-denied");
  }, [user, loading, publicPage, allowed, router]);

  // Public pages (and the root redirect page) render full-screen, no chrome.
  if (loading || publicPage) {
    return <div className="w-full h-full">{children}</div>;
  }
  if (!user || !allowed) return null;

  return (
    <div className="flex flex-1 overflow-hidden">
      <AppSidebar />
      {/* min-w-0 (as TMS): without it a wide table stretches this column — and the header with
          its ☰ / HELP / LOGOUT — past the screen edge instead of letting the table scroll. */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* As the TMS header: 57px — the SAME as the sidebar's logo block (change both or
            neither), #3482AE, 12px normal-weight white text, 20px icons, no hover background.
            The ☰ lines up with the page content (24px in); HELP / LOGOUT end 24px from the right. */}
        <header
          className="z-10 flex shrink-0 items-center justify-between bg-[#3482AE] py-2 pl-3 pr-1 text-[12px] font-normal text-white sm:pl-6 sm:pr-3"
          style={{ height: 57 }}
        >
          <SidebarTrigger className="border-none bg-transparent p-0 shadow-none hover:bg-transparent hover:text-white" />
          <div className="flex items-center space-x-4">
            <a
              // Step-by-step guide in the same design as the TMS one (public/user_manual/help.html).
              href={`${BASE_PATH}/user_manual/help.html`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 rounded px-3 py-1.5 transition-colors"
            >
              <HelpCircle className="h-5 w-5" /><span>HELP</span>
            </a>
            <button className="flex items-center space-x-2 rounded px-3 py-1.5 transition-colors" onClick={logout}>
              <LogOut className="w-5 h-5" /><span>LOGOUT</span>
            </button>
          </div>
        </header>
        {/* As TMS: <main> has no padding; the page sits in a p-3 sm:p-6 wrapper (TMS puts that
            class on every page's outer div — here once, for every page). The footer comes after
            <main> in the normal flow, so no bottom gap is needed for it. */}
        <main id="main-content" className="flex-1 overflow-auto bg-[#f4f6f9]">
          <div className="p-3 sm:p-6">{children}</div>
        </main>
        <ScrollFooter />
      </div>
    </div>
  );
}
