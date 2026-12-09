import CollapsibleCard from "@/components/ui/common/CollapsibleCard";
import DetailField from "./DetailField";
import { formatDisplayDate } from "@/utils/dateUtils";

/**
 * "1. EMPLOYEE DETAILS" — the requester.
 * `employee` is an employee object (employeeDetails API, or request.empDetails).
 */
export default function EmployeeDetailsSection({ employee, creationDate }) {
  const e = employee || {};
  // Reads both the new backend shape (empCode, fullName, plant.code, department.name,
  // designation.name) and the old one (employeeCode, employeeFname, plant.plantCode, dept.deptName …).
  const name =
    e.fullName || [e.firstName ?? e.employeeFname, e.lastName ?? e.employeeLname].filter(Boolean).join(" ");
  return (
    <CollapsibleCard title="1. EMPLOYEE DETAILS">
      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DetailField label="Emp Code" value={e.empCode ?? e.employeeCode} />
        <DetailField label="Emp Name" value={name} />
        <DetailField label="Plant" value={e.plant?.code ?? e.plant?.plantCode} />
        <DetailField label="Department" value={e.department?.name ?? e.dept?.deptName} />
        <DetailField label="Designation" value={e.designation?.name ?? e.designation?.desigName} />
        <DetailField label="Creation Date" value={formatDisplayDate(creationDate)} />
      </div>
    </CollapsibleCard>
  );
}
