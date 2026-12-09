"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { API_BASE_URL } from "@/config/api";
import { redirectAfterLogout } from "@/config/auth";
import { getDashboardPath, getUserRole } from "@/lib/permissions";
import {
  clearSession, getToken, IDLE_TIMEOUT_MS, isIdleExpired, KEEP_ALIVE_EVERY_MS, markActivity, msSinceActivity,
  msSinceRenewed, sessionExpired, WARN_BEFORE_MS,
} from "@/lib/session";
import { apiGet } from "@/lib/api";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Restore session on page load. A session saved before login tokens existed (no "token")
  // cannot call the backend any more, so it is dropped and the user signs in again.
  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored && stored !== "undefined") {
      // No token (very old login): sign in again. Away 30+ minutes (tab closed / PC asleep):
      // say so, then sign in again.
      if (!getToken()) {
        clearSession();
      } else if (isIdleExpired()) {
        sessionExpired(true);
      } else {
        try {
          setUser(JSON.parse(stored));
        } catch (err) {
          console.error("Failed to parse stored user:", err);
          clearSession();
        }
      }
    }
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    const empCode = localStorage.getItem("global_emp_code");
    try {
      if (empCode) await axios.post(`${API_BASE_URL}/auth/logout/`);
    } catch (err) {
      console.error("Logout API error:", err);
    }
    // Do NOT clear React state here: this is a full-page navigation, and clearing state
    // first would make ProtectedLayout redirect before the logout redirect below runs.
    clearSession();
    redirectAfterLogout();
  }, []);

  // Idle timeout — 30 minutes with no mouse / keyboard / touch / scroll activity (in any VAS tab)
  // logs out; same limit as the backend's sliding session (app.auth.idle-minutes). Checked against
  // the clock every 10 s and the moment the tab is shown again, so a sleeping PC or a background
  // tab cannot stop it. Activity also renews the backend session (keep-alive, at most every
  // 5 minutes), so a user reading a page without loading data is not cut off by the backend.
  useEffect(() => {
    if (!user) return;
    let pinging = false;
    let done = false;
    const keepAlive = () => {
      if (pinging || msSinceRenewed() < KEEP_ALIVE_EVERY_MS) return;
      pinging = true;
      apiGet("auth/session").catch(() => {}).finally(() => { pinging = false; });
    };
    // The "about to expire" warning: while it is open, only its button keeps the session (moving
    // the mouse over it does not), as on banking / ERP sites.
    let warning = false;
    const showWarning = async () => {
      warning = true;
      const { default: Swal } = await import("sweetalert2");
      const left = () => Math.max(0, Math.ceil((IDLE_TIMEOUT_MS - msSinceActivity()) / 1000));
      const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      let tick;
      const res = await Swal.fire({
        icon: "warning",
        title: "Session About to Expire",
        html: `There has been no activity for a while. You will be logged out in <b id="vas-session-left">${fmt(left())}</b>.`,
        showCancelButton: true,
        confirmButtonText: "Stay Logged In",
        cancelButtonText: "Logout",
        confirmButtonColor: "#3482AE",
        cancelButtonColor: "#6b7280",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          tick = setInterval(() => {
            const el = document.getElementById("vas-session-left");
            if (el) el.textContent = fmt(left());
          }, 1000);
        },
        willClose: () => clearInterval(tick),
      });
      warning = false;
      if (done) return; // expired while open — the expired message has taken over
      if (res.isConfirmed) {
        markActivity(true);
        apiGet("auth/session").catch(() => {}); // renew the backend session now
      } else if (res.dismiss === Swal.DismissReason.cancel) {
        done = true;
        logout();
      }
    };
    const check = () => {
      if (done) return true;
      const idle = msSinceActivity();
      if (idle >= IDLE_TIMEOUT_MS) {
        done = true;
        axios.post(`${API_BASE_URL}/auth/logout/`).catch(() => {});
        sessionExpired(true); // clears the session, shows "Session Expired", then leaves
        return true;
      }
      // Another tab was active (shared clock): close this tab's warning.
      if (warning && idle < IDLE_TIMEOUT_MS - WARN_BEFORE_MS) {
        import("sweetalert2").then(({ default: Swal }) => Swal.close());
      }
      if (!warning && idle >= IDLE_TIMEOUT_MS - WARN_BEFORE_MS) showWarning();
      return false;
    };
    const onActivity = () => {
      if (check() || warning) return; // expired, or waiting for the warning's button
      markActivity();
      keepAlive();
    };
    const onVisible = () => { if (document.visibilityState === "visible") check(); };

    // capture: scroll does not bubble, so scrolling a table / the page area is caught too.
    const opts = { capture: true, passive: true };
    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "wheel"];
    events.forEach((e) => window.addEventListener(e, onActivity, opts));
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    const interval = setInterval(check, 10 * 1000);
    if (!check()) { markActivity(true); keepAlive(); }
    return () => {
      clearInterval(interval);
      events.forEach((e) => window.removeEventListener(e, onActivity, opts));
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
    };
  }, [user, logout]);

  /**
   * Login — new Java 21 backend.
   * POST /auth/login { empCode, password }
   *   -> { success, message, data: { employee: {...}, roles: ["ADMIN", ...], token } }
   * Every employee in db_ems can sign in; one with no VAS role gets EMPLOYEE.
   * Returns the dashboard path; also navigates there unless { redirect: false }.
   */
  const login = async (emp_code, emp_pass, { redirect = true } = {}) => {
    let body;
    try {
      const res = await axios.post(`${API_BASE_URL}/auth/login/`, {
        empCode: Number(emp_code),
        password: emp_pass,
      });
      body = res.data;
    } catch (err) {
      // 4xx/5xx still carry the { success, message } envelope.
      if (err.response) throw new Error(err.response.data?.message || `Login failed: ${err.response.status}`);
      if (err.request) throw new Error("No response from server");
      throw new Error(err?.message || "Login failed");
    }

    if (!body?.success || !body.data?.employee) {
      throw new Error(body?.message || "User Not Found.");
    }

    const { employee: emp, roles = [], token } = body.data;
    if (!token) throw new Error("The server did not return a login token. Please try again.");
    // Kept in the { authority } shape lib/permissions.js reads.
    const authorities = roles.map((r) => ({ authority: r }));
    if (authorities.length === 0) {
      const e = new Error("Access denied - unauthorized user");
      e.code = "UNAUTHORISED";
      throw e;
    }

    const u = { authorities };
    const mainRole = getUserRole(u);
    const otherRole = roles.find((r) => r !== mainRole) || null;
    const empCode = String(emp.empCode);

    const userData = {
      employee: emp,
      authorities,
      username: empCode,
      userFname: emp.firstName,
      userLname: emp.lastName,
      department: emp.department ? { id: emp.department.id, deptName: emp.department.name } : null,
      designation: emp.designation ? { id: emp.designation.id, desigName: emp.designation.name } : null,
      plant: emp.plant ? { id: emp.plant.id, plantCode: emp.plant.code, plantName: emp.plant.name } : null,
      empCode,
      name: emp.fullName || `${emp.firstName || ""} ${emp.lastName || ""}`.trim(),
      global_emp_code: empCode,
      global_authority: mainRole,
      global_authority1: otherRole,
      global_user_dept: emp.department?.name ?? null,
      global_user_dept_id: emp.department?.id ?? null,
      global_user_designation: emp.designation?.name ?? null,
      global_plant_id: emp.plant?.id ?? null,
    };

    // Fresh session: start the idle clock now, before the idle check sees the new user (an old
    // value from an earlier session would otherwise log them straight out).
    markActivity(true);
    setUser(userData);
    // The login token every API call sends (lib/api.js). Kept apart from "user".
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData));
    // Individual keys kept for parity with the JSP app.
    localStorage.setItem("global_emp_code", userData.global_emp_code);
    localStorage.setItem("global_authority", userData.global_authority);
    if (userData.global_authority1) localStorage.setItem("global_authority1", userData.global_authority1);
    if (userData.global_user_dept != null) localStorage.setItem("global_user_dept", userData.global_user_dept);
    if (userData.global_user_dept_id != null) localStorage.setItem("global_user_dept_id", String(userData.global_user_dept_id));
    if (userData.global_user_designation != null) localStorage.setItem("global_user_designation", userData.global_user_designation);
    if (userData.global_plant_id != null) localStorage.setItem("global_plant_id", String(userData.global_plant_id));
    localStorage.setItem("name", userData.name);

    const path = getDashboardPath(userData);
    if (redirect) router.push(path);
    return path;
  };

  /** Clears the session without leaving the app (used before a portal hand-off login). */
  const logoutSilent = async () => {
    const empCode = localStorage.getItem("global_emp_code");
    try {
      if (empCode) await axios.post(`${API_BASE_URL}/auth/logout/`);
    } catch (err) {
      console.error("Silent logout API error:", err);
    }
    setUser(null);
    clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, logoutSilent, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
