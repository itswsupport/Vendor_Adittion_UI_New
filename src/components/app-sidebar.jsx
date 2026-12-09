"use client";

// Converted from links/siderBar.jsp + sessionLogin.jsp → loginData().
// Design: an EXACT copy of the TMS sidebar (uitms/src/components/app-sidebar.jsx, as deployed at
// replportal.co.in/tms) — #3482AE shell, 57px brand block, profile block, uppercase menu,
// every text 12px Exo #FFFFFF normal weight. Only the menu entries are VAS's own.
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { PORTAL_DASHBOARD_URL } from "@/config/auth";
import { BASE_PATH } from "@/config/api";
import { Sidebar, SidebarContent, SidebarGroup, SidebarHeader } from "@/components/ui/sidebar";
import { Home, User, LogOut, UserCheck, Settings, FileBarChart } from "lucide-react";
import { getUserRole, getVisibleSections } from "@/lib/permissions";

const ROLE_MENU = [
  { key: "categoryHead", href: "/CategoryHead", label: "Approver-1 Dashboard", icon: UserCheck },
  { key: "sourcingHead", href: "/SourcingHead", label: "Sourcing Head Dashboard", icon: UserCheck },
  { key: "higherAuthority", href: "/HigherAuthority", label: "Approver-2 Dashboard", icon: UserCheck },
  { key: "budgetController", href: "/BudgetController", label: "Approver-3 Dashboard", icon: UserCheck },
  { key: "adminSetting", href: "/AdminSetting", label: "Admin Setting", icon: Settings },
  { key: "reports", href: "/VendorReports", label: "Vendor Reports", icon: FileBarChart },
];

// TMS's nav entry, unchanged: 12px Exo, #FFFFFF, px-2 py-3, icon then label 9px apart.
const item = "flex items-center space-x-3 px-2 py-3 text-[12px] text-white w-full text-left whitespace-nowrap";

export function AppSidebar() {
  const { user, logout } = useAuth();
  const sections = getVisibleSections(user);
  const name = user?.name || user?.username || "User";
  const initial = name.toString().charAt(0);

  return (
    // TMS writes bg-[#2492AA] here, but the sidebar's inner layer paints bg-sidebar (#3482AE) over
    // it, so the TMS sidebar SHOWS #3482AE. Written as #3482AE so the phone drawer (no inner layer)
    // shows the same colour as the desktop.
    <Sidebar className="w-[19rem] bg-[#3482AE] text-white text-[12px] flex flex-col h-screen">
      {/* 57px — the SAME as the header's height in ProtectedLayout. CHANGE BOTH OR NEITHER. */}
      <SidebarHeader className="justify-center px-4 py-0 border-b border-white/30" style={{ height: 57 }}>
        <div className="flex items-center space-x-3">
          <img src={`${BASE_PATH}/RUCHA-LOGO-WHITE.png`} alt="Rucha Logo" style={{ opacity: 0.9, height: 45, width: "auto" }} />
          <span className="text-[12px] tracking-wide text-white">REPL VAS</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-0 border-b border-white/60">
        {/* Profile block */}
        <div className="px-4 py-3 flex items-center space-x-3">
          {/* fs-keep: the letter keeps TMS's bold, larger size (globals.css forces 12px / 400 elsewhere). */}
          <div className="fs-keep w-12 h-12 rounded-full border-4 border-white flex items-center justify-center bg-[#f5f5f5] overflow-hidden text-[#2492AA] font-bold text-lg">
            {initial}
          </div>
          <div>
            <div className="leading-tight text-[12px] text-white">{name}</div>
            <div className="text-[12px] text-white/70 tracking-wider">[{getUserRole(user) || "USER"}]</div>
          </div>
        </div>

        <hr className="border-t border-white/60 my-2" />

        <nav className="px-2 py-2 text-white">
          <SidebarGroup className="p-0">
            <ul className="space-y-0">
              <li>
                <a href={PORTAL_DASHBOARD_URL} className="flex items-center space-x-3 px-2 py-3 rounded-none text-[12px] text-white whitespace-nowrap">
                  <Home className="w-7 h-7 shrink-0" />
                  <span>HOME</span>
                </a>
              </li>

              {/* USER — visible to everyone (Send Request, Pending, Rejected, Approved Vendor List). */}
              <li>
                <Link href="/User" className={item}>
                  <User className="w-7 h-7 shrink-0" />
                  <span>USER</span>
                </Link>
              </li>

              {ROLE_MENU.filter((m) => sections[m.key]).map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className={item}>
                    <Icon className="w-7 h-7 shrink-0" />
                    <span>{label.toUpperCase()}</span>
                  </Link>
                </li>
              ))}

              <li>
                <button onClick={logout} className={item}>
                  <LogOut className="w-7 h-7 shrink-0" />
                  <span>LOGOUT</span>
                </button>
              </li>
            </ul>
          </SidebarGroup>
        </nav>
      </SidebarContent>
    </Sidebar>
  );
}
