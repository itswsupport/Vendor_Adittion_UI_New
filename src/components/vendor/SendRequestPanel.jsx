"use client";

// The Vendor Addition form body (employee details + supplier form).
// Converted from user/vendor_req_form.jsp + js_user_send_request.jsp (+ empDetails() in master/jsMaster.jsp).
// Shown inline on the User dashboard (/User) when the Send Request card is clicked.
import { useEffect, useState } from "react";
import EmployeeDetailsSection from "./EmployeeDetailsSection";
import VendorRequestForm from "./VendorRequestForm";
import { useAuth } from "@/context/AuthContext";
import { getEmployeeDetails } from "@/services/masterService";
import { unwrap } from "@/lib/vendorFields";
import { todayDate } from "@/utils/dateUtils";

export default function SendRequestPanel({ onSaved, onCancel }) {
  const { user } = useAuth();
  const [employee, setEmployee] = useState(null);

  useEffect(() => {
    if (!user?.global_emp_code) return;
    getEmployeeDetails(user.global_emp_code)
      .then((res) => setEmployee(unwrap(res)))
      .catch((err) => console.error("employeeDetails failed:", err));
  }, [user?.global_emp_code]);

  return (
    <>
      <EmployeeDetailsSection employee={employee} creationDate={todayDate()} />
      <VendorRequestForm mode="new" onSaved={onSaved} onCancel={onCancel} />
    </>
  );
}
