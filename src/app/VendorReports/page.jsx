"use client";

// Converted from setting/vendor_reports.jsp + jsVendorReports.jsp.
// Same data and filters as the JSP (From Date = GST R1 month, To Date = GST 3B month, Category,
// Status); every change reloads the list, Reset clears them all. Shown in the shared DataTable,
// with the filter row above it and Excel / PDF / Print inside the table's card (toolbar row).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, Layers, ListFilter, RotateCcw } from "lucide-react";
import Button from "@mui/material/Button";
import PageTitle from "@/components/ui/common/PageTitle";
import SectionCard from "@/components/ui/common/SectionCard";
import DataTable from "@/components/ui/common/DataTable";
import SearchableSelect from "@/components/ui/common/SearchableSelect";
import ViewIdButton from "@/components/vendor/ViewIdButton";
import StatusBadge from "@/components/vendor/StatusBadge";
import { PageError } from "@/components/vendor/PageState";
import { buildUrl } from "@/lib/urlCrypto";
import { additionNo, flattenRequest, gstMonthToInput, inputToGstMonth, unwrap } from "@/lib/vendorFields";
import { formatDisplayDate } from "@/utils/dateUtils";
import { getCategoryList } from "@/services/masterService";
import { getVendorReport } from "@/services/reportService";

const HEADER = "#3482AE";
// Filter row styled exactly like the TMS dashboards (uitms SupportDashboard / HodDashboard):
// same label, box, field wrapper and MUI Reset button. One height for every box in the row.
const FILTER_HEIGHT = 30;
const labelCls =
  "flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold uppercase text-[#3482AE]";
const inputCls =
  "w-full sm:w-64 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:border-[#3482AE] focus:outline-none focus:ring-1 focus:ring-[#3482AE]";
/** Keeps a label with its own box when the row wraps. */
const fieldCls = "flex w-full flex-col gap-1 sm:w-auto sm:flex-row sm:items-center sm:gap-2";

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: 0, label: "Pending" },
  { value: 1, label: "Approved" },
  { value: 2, label: "Rejected" },
];

const EMPTY_FILTERS = { fromDate: "", toDate: "", categoryId: "", status: "" };

const orNA = (v) => (v == null || String(v).trim() === "" ? "NA" : v);

/** Icon + label, then the control, on one line. */
function FilterField({ icon: Icon, label, children }) {
  return (
    <div className={fieldCls}>
      <label className={labelCls}>
        <Icon className="h-3.5 w-3.5" /> {label}
      </label>
      {children}
    </div>
  );
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * GST month picker. value / onChange use the stored text ("November,2026"); the box shows
 * "11/2026" (or a grey "MM/YYYY" placeholder). Click opens a year + 12-month calendar. Our own
 * picker, not <input type="month">, so the browser's "---------, ----" never shows.
 */
function MonthInput({ value, onChange }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const selected = gstMonthToInput(value); // "2026-11" or ""
  const [selYear, selMonth] = selected ? selected.split("-").map(Number) : [null, null];
  const [year, setYear] = useState(selYear || new Date().getFullYear());

  // Close on a click outside.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const toggle = () => {
    if (!open) setYear(selYear || new Date().getFullYear());
    setOpen((o) => !o);
  };

  const pick = (m) => {
    onChange(inputToGstMonth(`${year}-${String(m).padStart(2, "0")}`));
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full sm:w-auto">
      <button
        type="button"
        onClick={toggle}
        style={{ height: FILTER_HEIGHT, paddingTop: 0, paddingBottom: 0 }}
        className={`${inputCls} flex items-center justify-between text-left ${open ? "border-[#3482AE] ring-1 ring-[#3482AE]" : ""}`}
      >
        <span className={selected ? "text-gray-700" : "text-gray-400"}>
          {selected ? `${String(selMonth).padStart(2, "0")}/${selYear}` : "MM/YYYY"}
        </span>
        <CalendarDays className="w-4 h-4 text-gray-500" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-[220px] rounded border border-gray-300 bg-white p-2 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => setYear((y) => y - 1)} className="rounded p-1 hover:bg-gray-100" title="Previous year">
              <ChevronLeft className="w-4 h-4 text-[#3482AE]" />
            </button>
            <span className="text-sm font-bold text-[#3482AE]">{year}</span>
            <button type="button" onClick={() => setYear((y) => y + 1)} className="rounded p-1 hover:bg-gray-100" title="Next year">
              <ChevronRight className="w-4 h-4 text-[#3482AE]" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {MONTH_SHORT.map((label, i) => {
              const active = selYear === year && selMonth === i + 1;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => pick(i + 1)}
                  className={`rounded py-1.5 text-[13px] ${active ? "bg-[#3482AE] text-white font-semibold" : "text-gray-700 hover:bg-[#e0f0fa]"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function VendorReportsPage() {
  const router = useRouter();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [categories, setCategories] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCategoryList()
      .then((res) => setCategories(unwrap(res) || []))
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getVendorReport(filters);
      setRows((unwrap(res) || []).map(flattenRequest));
    } catch (err) {
      setError(err.message || "Failed to load the vendor report.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const set = (name, value) => setFilters((f) => ({ ...f, [name]: value ?? "" }));

  const categoryOptions = useMemo(
    () => [
      { value: "", label: "All Categories" },
      ...categories.map((c) => ({ value: String(c.id), label: (c.name || "").trim() })),
    ],
    [categories]
  );

  const columns = [
    {
      key: "vendorAdditionNo",
      label: "VENDOR ADDITION NO.",
      width: 150,
      render: (row) => (
        <ViewIdButton id={additionNo(row)} onClick={() => router.push(buildUrl("/VendorReports/VendorView", { id: row.id }))} />
      ),
    },
    { key: "requesterName", label: "EMP NAME" },
    { key: "plantCode", label: "PLANT" },
    { key: "vendorName", label: "SUPPLIER NAME" },
    { key: "vendorCode", label: "VENDOR CODE", render: (row) => orNA(row.vendorCode) },
    { key: "customerCode", label: "CUSTOMER CODE", render: (row) => orNA(row.customerCode) },
    { key: "categoryName", label: "CATEGORY" },
    { key: "subCategoryName", label: "SUB-CATEGORY" },
    { key: "vendorGstR1", label: "FROM DATE" },
    { key: "vendorGst3B", label: "TO DATE" },
    { key: "vendorRegDate", label: "CREATION DATE", render: (row) => formatDisplayDate(row.vendorRegDate) },
    { key: "vendorStatus", label: "STATUS", render: (row) => <StatusBadge status={row.vendorStatus} /> },
  ];

  // Filters (above Excel / PDF / Print and the table) — each change reloads the list, as in the JSP.
  const filterBar = (
    <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
      <FilterField icon={CalendarDays} label="From Date">
        <MonthInput value={filters.fromDate} onChange={(v) => set("fromDate", v)} />
      </FilterField>
      <FilterField icon={CalendarDays} label="To Date">
        <MonthInput value={filters.toDate} onChange={(v) => set("toDate", v)} />
      </FilterField>
      <FilterField icon={Layers} label="Category">
        <div className="w-full sm:w-56">
          <SearchableSelect
            options={categoryOptions}
            value={filters.categoryId}
            onChange={(v) => set("categoryId", v)}
            placeholder="All Categories"
            height={FILTER_HEIGHT}
          />
        </div>
      </FilterField>
      <FilterField icon={ListFilter} label="Status">
        <div className="w-full sm:w-44">
          <SearchableSelect
            options={STATUS_OPTIONS}
            value={filters.status}
            onChange={(v) => set("status", v)}
            placeholder="All Status"
            height={FILTER_HEIGHT}
          />
        </div>
      </FilterField>
      {/* Same MUI Button as the TMS Reset (and the DataTable's PDF / Excel / Print). */}
      <Button
        size="small"
        variant="contained"
        disableElevation
        disableRipple
        startIcon={<RotateCcw className="h-4 w-4" />}
        onClick={() => setFilters(EMPTY_FILTERS)}
        sx={{ backgroundColor: HEADER, color: "#fff", fontSize: "12px", boxShadow: "none", "&:hover": { backgroundColor: HEADER, boxShadow: "none" } }}
      >
        Reset
      </Button>
    </div>
  );

  return (
    <div>
      <PageTitle title="VENDOR REPORTS" />

      <SectionCard title="Vendor Reports">
        {/* Filters first; Excel / PDF / Print sit inside the table's card, on its toolbar row. */}
        <div className="mb-3">{filterBar}</div>
        {/* The backend returns only the requests in this user's VENDOR-REPORT scope. */}
        <p className="mb-2 text-[11px] text-gray-500">
          Showing requests for the plants (and, for the Vendor Report role, the categories and sub-categories) given to you in Login Access.
        </p>
        {error ? (
          <PageError message={error} onRetry={load} />
        ) : (
          <DataTable data={rows} columns={columns} loading={loading} reportTitle="Vendor Reports" />
        )}
      </SectionCard>
    </div>
  );
}
