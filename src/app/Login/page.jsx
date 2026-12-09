"use client";

// Login by employee code + a dummy password field. Any password is accepted for now; the
// request still sends the fixed placeholder password, same as login_check.jsp
// (the backend runs with login.password-verify=false).
// After login the user is sent to the dashboard of the role assigned to that employee
// code in the database (see getDashboardPath in lib/permissions.js).
import { useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BASE_PATH } from "@/config/api";
import { PORTAL_LOGIN_PASS } from "@/config/auth";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [empCode, setEmpCode] = useState("");
  // Dummy password for now: any non-empty value is accepted. It is NOT sent to the
  // backend — the fixed PORTAL_LOGIN_PASS is used instead (password-verify=false).
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = empCode.trim();
    if (!code) {
      Swal.fire("Error", "Please enter Employee Code", "error");
      return;
    }
    if (!/^\d+$/.test(code)) {
      Swal.fire("Error", "Employee Code must contain numbers only", "error");
      return;
    }
    if (!password) {
      Swal.fire("Error", "Please enter Password", "error");
      return;
    }
    setLoading(true);
    try {
      await login(code, PORTAL_LOGIN_PASS);
    } catch (err) {
      if (err.code === "UNAUTHORISED") router.replace("/access-denied");
      else Swal.fire("Login Failed", err.message || "User Not Found.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-[#3482AE] to-[#1a5276]">
      <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <img src={`${BASE_PATH}/Ruchapvtlogo.png`} alt="Logo" className="h-20 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-[#3482AE]">REPL VAS</h1>
          <p className="text-gray-500 text-sm mt-1">Vendor Addition System</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-[#3482AE] mb-2 uppercase">Employee Code</label>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={empCode}
              onChange={(e) => setEmpCode(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-[#3482AE] focus:ring-1 focus:ring-[#3482AE]"
              placeholder="Enter Employee Code"
            />
          </div>
          <div className="mb-6">
            <label className="block text-sm font-semibold text-[#3482AE] mb-2 uppercase">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 pr-10 text-sm focus:outline-none focus:border-[#3482AE] focus:ring-1 focus:ring-[#3482AE]"
                placeholder="Enter Password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-[#3482AE]"
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3482AE] text-white py-2.5 rounded font-semibold text-sm hover:bg-[#2a6d8f] disabled:opacity-50 transition-colors"
          >
            {loading ? "SIGNING IN..." : "SIGN IN"}
          </button>
        </form>

        <div className="text-center mt-6 text-xs text-gray-400">
          Copyright &copy; 2021-2026 Rucha Engineers Pvt. Ltd.
        </div>
      </div>
    </div>
  );
}
