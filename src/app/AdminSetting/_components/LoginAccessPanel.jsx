"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Pencil } from "lucide-react";
import DataTable from "@/components/ui/common/DataTable";
import Modal from "@/components/ui/common/Modal";
import SearchableSelect from "@/components/ui/common/SearchableSelect";
import CheckMultiSelect from "@/components/ui/common/CheckMultiSelect";
import { getEmployeeList, getPlantList, getCategoryList, getSubCategoryList } from "@/services/masterService";
import { getLoginAccessList, saveLoginAccess, updateLoginAccess, getRoleMasterList } from "@/services/settingService";
import { confirmMasterUpdate, savedToast, warnAlert } from "@/lib/masterAlerts";
import { ROLES } from "@/lib/permissions";
import { MasterCard, FormButtons, statusCell, SIDEBAR_COLOR, labelCls, unwrapList } from "./MasterParts";

/**
 * Login Access — db_ems.vas_user_role_access: who gets which role, for which companies, plants,
 * categories and sub categories. This is where access to the application is managed.
 *
 *   list   GET  /login-access
 *   add    POST /login-access        { companyIds[], plantIds[], empCode, roleIds[], categoryIds[], subCategoryIds[] }
 *   edit   PUT  /login-access/{id}   { ...same, status }
 *
 * ONE row per employee: the ticked roles ("1,7"), companies, plants, categories and sub categories
 * are saved in that row as comma-separated ids. Giving an employee another role adds it to THEIR
 * row — picking an employee who already has a row in Add opens that row instead. Ticking ADMIN
 * also ticks REPORT-VIEWER (it can be unticked). Older employees may still have one row per role;
 * a role is never in two rows of one employee (the backend checks).
 *
 * The form is a chain, each step narrowing the next:
 *   Companies (tick one or many) -> Plants (of the ticked companies; tick one or many;
 *   each ticked company needs at least one) -> Employee (emp_status = 1)
 *   -> Role (Active roles) -> Categories (Active; tick one or many)
 *   -> Sub Categories (of the ticked categories; tick one or many)
 * A ticked category with sub categories needs at least one of them ticked.
 *
 * Rows created before 2026-11-18 have no company / plants / categories / sub categories — "-".
 */
const dash = (v) => (v == null || v === "" ? "-" : v);
const str = (v) => (v == null ? "" : String(v));
const strs = (list) => (Array.isArray(list) ? list.map(str) : []);
/** Does `have` contain every id in `all` (and is there anything to contain)? */
const coversAll = (have, all) => all.length > 0 && all.every((id) => have.includes(id));
// roleIds: one or many roles, all saved in the same row (role_id "1,7").
const EMPTY_FORM = {companyIds: [], plantIds: [], empCode: "", roleIds: [], categoryIds: [], subCategoryIds: [], status: 1 };
/** The roles of a row (roleIds; a single roleId from an older backend). */
const rowRoles = (r) => strs(r?.roleIds?.length ? r.roleIds : r?.roleId != null ? [r.roleId] : []);
// Role names compared ignoring case, spaces, "-" and "_" (as permissions.js / BuiltInRole.matches).
const roleKey = (n) => String(n || "").trim().toUpperCase().replace(/[\s_-]+/g, "");

/**
 * A list cell: "All Plants (17)" when the row covers everything, otherwise EVERY item written
 * out, wrapping onto more lines (the row grows to fit).
 */
const listCell = (text) => <span className="block whitespace-normal break-words py-1">{text || "-"}</span>;

export default function LoginAccessPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  // Lists for the dropdowns.
  const [plants, setPlants] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);

  // Filters above the table: tick one or many; nothing ticked = all.
  const [filterCompanies, setFilterCompanies] = useState([]);
  const [filterRoles, setFilterRoles] = useState([]);

  const [showForm, setShowForm] = useState(false);
  // null while adding; the row while editing.
  const [editing, setEditing] = useState(null);
  // A note above the form (e.g. "this employee already has a row — opened it").
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadRows = useCallback(() => {
    setLoading(true);
    return getLoginAccessList()
      .then((res) => setRows(unwrapList(res)))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRows();
    getPlantList().then((res) => setPlants(unwrapList(res))).catch(() => setPlants([]));
    getEmployeeList().then((res) => setEmployees(unwrapList(res))).catch(() => setEmployees([]));
    getRoleMasterList().then((res) => setRoles(unwrapList(res))).catch(() => setRoles([]));
    getCategoryList().then((res) => setCategories(unwrapList(res))).catch(() => setCategories([]));
    getSubCategoryList().then((res) => setSubCategories(unwrapList(res))).catch(() => setSubCategories([]));
  }, [loadRows]);

  // What the edited row already has — kept selectable even if made Inactive since.
  const editingCats = useMemo(() => strs(editing?.categoryIds), [editing]);
  const editingSubs = useMemo(() => strs(editing?.subCategoryIds), [editing]);
  const editingRoles = useMemo(() => rowRoles(editing), [editing]);

  // ADMIN ticks REPORT-VIEWER too — found by name; only an Active REPORT-VIEWER role is used.
  const adminRole = useMemo(() => roles.find((r) => roleKey(r.name) === "ADMIN"), [roles]);
  const vendorReportRole = useMemo(
    () => roles.find((r) => roleKey(r.name) === roleKey(ROLES.VENDOR_REPORT) && r.status === 1),
    [roles]
  );

  // ---- dropdown options ------------------------------------------------------------------
  const companyOptions = useMemo(() => {
    const byId = new Map();
    plants.forEach((p) => p.companyId != null && !byId.has(str(p.companyId)) && byId.set(str(p.companyId), p.companyName));
    return [...byId].map(([value, label]) => ({ value, label }));
  }, [plants]);

  // The plants of every ticked company — the plant code only (1001, 1002 … 2001, 3001), as
  // everywhere else plants are shown. Codes are unique across companies.
  const plantOptions = useMemo(
    () =>
      form.companyIds.flatMap((cid) =>
        plants.filter((p) => str(p.companyId) === cid).map((p) => ({ value: str(p.plantId), label: str(p.plantCode) }))
      ),
    [plants, form.companyIds]
  );

  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: str(e.empCode), label: `${e.empCode} - ${e.fullName ?? ""}` })),
    [employees]
  );

  const roleOptions = useMemo(
    () =>
      roles
        // Active roles, plus any the edited row already has (even if made Inactive since).
        .filter((r) => r.status === 1 || editingRoles.includes(str(r.id)))
        .map((r) => ({ value: str(r.id), label: r.name })),
    [roles, editingRoles]
  );
  const categoryOptions = useMemo(
    () =>
      categories
        .filter((c) => c.status === 1 || editingCats.includes(str(c.id)))
        .map((c) => ({ value: str(c.id), label: c.name })),
    [categories, editingCats]
  );

  const activeSubsOf = useCallback(
    (categoryId) =>
      subCategories.filter(
        (s) => str(s.categoryId) === str(categoryId) && (s.status === 1 || editingSubs.includes(str(s.id)))
      ),
    [subCategories, editingSubs]
  );

  // The sub categories of every ticked category, "CATEGORY / Sub" when more than one is ticked.
  const subCategoryOptions = useMemo(() => {
    const many = form.categoryIds.length > 1;
    return form.categoryIds.flatMap((cid) => {
      const catName = categories.find((c) => str(c.id) === cid)?.name ?? "";
      return activeSubsOf(cid).map((s) => ({ value: str(s.id), label: many ? `${catName} / ${s.name}` : s.name }));
    });
  }, [form.categoryIds, categories, activeSubsOf]);

  const filterRoleOptions = useMemo(() => roles.map((r) => ({ value: str(r.id), label: r.name })), [roles]);

  const labelOf = (options, value) => options.find((o) => o.value === str(value))?.label ?? (value ? str(value) : "-");

  // ---- table -----------------------------------------------------------------------------
  // Newest first, so a row just added shows at the top of page 1.
  const shown = useMemo(
    () =>
      rows
        .filter(
          (r) =>
            // A row shows when it covers ANY ticked company, and holds ANY of the ticked roles.
            (!filterCompanies.length || strs(r.companyIds).some((id) => filterCompanies.includes(id))) &&
            (!filterRoles.length || rowRoles(r).some((id) => filterRoles.includes(id)))
        )
        .slice()
        .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
        // What each list cell shows — the table sorts, searches and exports by these too.
        .map((r) => ({
          ...r,
          companyText: (r.companyNames ?? []).join(", "),
          roleText: (r.roleNames ?? []).join(", ") || r.roleName || "",
          plantText: plantDisplay(r),
          categoryText: categoryDisplay(r),
          subCategoryText: subCategoryDisplay(r),
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, filterCompanies, filterRoles, plants, categories, subCategories]
  );

  /*
   * "All …" when a row covers EVERYTHING there is to pick, otherwise the list:
   *   Plant         every plant of the row's companies         -> "All Plants (17)"
   *   Category      every Active category                      -> "All Categories (10)"
   *   Sub Category  every Active sub category of its categories -> "All Sub Categories (21)"
   * The master lists are loaded once for the form, so this needs no extra request.
   */
  function plantDisplay(r) {
    const have = strs(r.plantIds);
    if (!have.length) return "-";
    const companies = strs(r.companyIds);
    const all = plants.filter((p) => companies.includes(str(p.companyId))).map((p) => str(p.plantId));
    if (coversAll(have, all)) return `All Plants (${all.length})`;
    // Codes in order: 1001, 1002 … 1015, 1041, 1042, 9001.
    return (r.plantCodes ?? []).slice().sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(String(b))).join(", ");
  }

  function categoryDisplay(r) {
    const have = strs(r.categoryIds);
    if (!have.length) return "-";
    const all = categories.filter((c) => c.status === 1).map((c) => str(c.id));
    if (coversAll(have, all)) return `All Categories (${all.length})`;
    return (r.categoryNames ?? []).join(", ");
  }

  function subCategoryDisplay(r) {
    const have = strs(r.subCategoryIds);
    if (!have.length) return "-";
    const cats = strs(r.categoryIds);
    const all = subCategories.filter((s) => s.status === 1 && cats.includes(str(s.categoryId))).map((s) => str(s.id));
    if (coversAll(have, all)) return `All Sub Categories (${all.length})`;
    return (r.subCategoryNames ?? []).join(", ");
  }

  // ---- form ------------------------------------------------------------------------------
  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value ?? "" }));

  // Unticking a company also unticks its plants.
  const setCompanyIds = (ids) =>
    setForm((f) => ({
      ...f,
      companyIds: ids,
      plantIds: f.plantIds.filter((pid) => {
        const plant = plants.find((p) => str(p.plantId) === pid);
        return plant && ids.includes(str(plant.companyId));
      }),
    }));

  // Unticking a category also unticks its sub categories.
  const setCategoryIds = (ids) =>
    setForm((f) => ({
      ...f,
      categoryIds: ids,
      subCategoryIds: f.subCategoryIds.filter((sid) => {
        const sub = subCategories.find((s) => str(s.id) === sid);
        return sub && ids.includes(str(sub.categoryId));
      }),
    }));

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setNotice("");
    setForm(EMPTY_FORM);
    setError("");
  };

  const openAdd = () => {
    closeForm();
    // The ticked filter companies and (Active) roles carry into the form.
    const activeRoleIds = new Set(roles.filter((r) => r.status === 1).map((r) => str(r.id)));
    setForm({ ...EMPTY_FORM, companyIds: [...filterCompanies], roleIds: withVendorReport([], filterRoles.filter((id) => activeRoleIds.has(id))) });
    setShowForm(true);
  };

  /** The form filled from a row: its roles, plants, categories … exactly as saved. */
  const formOf = (row) => ({
    companyIds: strs(row.companyIds),
    plantIds: strs(row.plantIds),
    empCode: str(row.empCode),
    roleIds: rowRoles(row),
    categoryIds: strs(row.categoryIds),
    subCategoryIds: strs(row.subCategoryIds),
    status: row.status ?? 1,
  });

  const onEdit = (row) => {
    setEditing(row);
    setForm(formOf(row));
    setNotice("");
    setError("");
    setShowForm(true);
  };

  /** The employee's row to add roles to: their Active row first, else their oldest. */
  const rowOfEmployee = (empCode) => {
    const theirs = rows.filter((r) => str(r.empCode) === str(empCode)).sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
    return theirs.find((r) => Number(r.status) !== 0) || theirs[0] || null;
  };

  // Add: picking an employee who already has a row opens THAT row, with the roles ticked so far
  // added — so a new role goes into the same row (role_id "1,7") instead of a second row.
  const onEmployeeChange = (value) => {
    const code = str(value);
    // Still adding (or the row was only opened because of the employee picked in Add).
    const adding = !editing || !!notice;
    const existing = adding && code ? rowOfEmployee(code) : null;
    if (!existing) {
      if (editing && notice) {
        // Another employee picked after a row was opened: back to a fresh Add for them.
        setEditing(null);
        setNotice("");
        setForm({ ...EMPTY_FORM, companyIds: [...filterCompanies], empCode: code });
        return;
      }
      setField("empCode", code);
      return;
    }
    if (editing && existing.id === editing.id) return;
    const base = formOf(existing);
    setEditing(existing);
    // Only the roles YOU ticked carry over (not the roles of a row opened a moment ago).
    const ticked = editing ? form.roleIds.filter((id) => !rowRoles(editing).includes(id)) : form.roleIds;
    setForm({ ...base, roleIds: withVendorReport(base.roleIds, [...base.roleIds, ...ticked]) });
    setError("");
    setNotice(
      `${existing.employeeName || code} already has Login Access (${(existing.roleNames ?? []).join(", ") || existing.roleName || "no role"}). ` +
      "Their row is open — tick the new role(s) and click UPDATE; they are added to the same row."
    );
  };

  /**
   * Ticking ADMIN also ticks REPORT-VIEWER (only when ADMIN was not ticked before, so unticking
   * REPORT-VIEWER afterwards sticks). Nothing happens when REPORT-VIEWER is not an Active role.
   */
  function withVendorReport(before, next) {
    const admin = adminRole && str(adminRole.id);
    const vr = vendorReportRole && str(vendorReportRole.id);
    const ids = next.filter((id, i, all) => all.indexOf(id) === i);
    if (admin && vr && ids.includes(admin) && !before.includes(admin) && !ids.includes(vr)) ids.push(vr);
    return ids;
  }

  const setRoleIds = (ids) => setForm((f) => ({ ...f, roleIds: withVendorReport(f.roleIds, ids) }));


  // Roles this employee holds in their OTHER rows (older data: one row per role) — they cannot be
  // ticked here too (the backend refuses a role in two rows).
  const otherRowRoles = useMemo(() => {
    if (!form.empCode) return [];
    return rows
      .filter((r) => r.id !== editing?.id && str(r.empCode) === form.empCode)
      .flatMap((r) => rowRoles(r))
      .filter((id, i, all) => all.indexOf(id) === i);
  }, [rows, editing, form.empCode]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyIds.length) return setError("Select at least one company.");
    if (!form.plantIds.length) return setError("Select at least one plant.");
    // Every ticked company needs at least one of its plants ticked.
    for (const cid of form.companyIds) {
      const plantsOfCompany = plants.filter((p) => str(p.companyId) === cid).map((p) => str(p.plantId));
      if (!plantsOfCompany.some((pid) => form.plantIds.includes(pid))) {
        return setError(`Select at least one plant of "${labelOf(companyOptions, cid)}".`);
      }
    }
    if (!form.empCode) return setError("Select an employee.");
    if (!form.roleIds.length) return setError("Select at least one role.");
    const roleName = (id) => labelOf(roleOptions, id);
    const clash = form.roleIds.filter((id) => otherRowRoles.includes(id));
    if (clash.length) {
      return setError(
        `This employee already has ${clash.map(roleName).join(", ")} in another Login Access row. Untick it here, or remove it from that row first.`
      );
    }
    if (!form.categoryIds.length) return setError("Select at least one category.");

    // Every ticked category that has sub categories needs at least one of them ticked.
    for (const cid of form.categoryIds) {
      const subsOfCat = activeSubsOf(cid).map((s) => str(s.id));
      if (subsOfCat.length && !subsOfCat.some((sid) => form.subCategoryIds.includes(sid))) {
        return setError(`Select at least one sub category of "${labelOf(categoryOptions, cid)}".`);
      }
    }

    // ONE approver per level for the same requests: an Active Approver-1/2/3 must not share a
    // sub category AND a plant with another employee's Active row holding the same role. The
    // backend checks the same (409) — this only shows the message before anything is sent.
    if (Number(editing ? form.status : 1) !== 0) {
      for (const level of ["APPROVER-1", "APPROVER-2", "APPROVER-3"]) {
        const roleIdsOfLevel = roles.filter((r) => roleKey(r.name) === roleKey(level) && r.status === 1).map((r) => str(r.id));
        if (!form.roleIds.some((id) => roleIdsOfLevel.includes(id))) continue;
        const other = rows.find((r) =>
          r.id !== editing?.id &&
          str(r.empCode) !== form.empCode &&
          Number(r.status) !== 0 &&
          rowRoles(r).some((id) => roleIdsOfLevel.includes(id)) &&
          strs(r.subCategoryIds).some((sid) => form.subCategoryIds.includes(sid)) &&
          strs(r.plantIds).some((pid) => form.plantIds.includes(pid))
        );
        if (!other) continue;
        const label = level.charAt(0) + level.slice(1).toLowerCase(); // "Approver-1"
        const sharedSubs = strs(other.subCategoryIds).filter((sid) => form.subCategoryIds.includes(sid));
        const sharedCats = [...new Set(sharedSubs.map((sid) => str(subCategories.find((s) => str(s.id) === sid)?.categoryId)))];
        const catNames = sharedCats.map((cid) => str(categories.find((c) => str(c.id) === cid)?.name ?? cid)).join(", ");
        const subNames = sharedSubs.map((sid) => str(subCategories.find((s) => str(s.id) === sid)?.name ?? sid)).join(", ");
        const plantCodes = strs(other.plantIds).filter((pid) => form.plantIds.includes(pid))
          .map((pid) => str(plants.find((p) => str(p.plantId) === pid)?.plantCode ?? pid)).join(", ");
        await warnAlert(
          `${label} already set`,
          `${label} is already set for category ${catNames}, sub-category ${subNames} and plant ${plantCodes}: ` +
          `${other.employeeName || ""} (${other.empCode}). First make that Login Access row Inactive ` +
          `(or untick ${label} there), then you can set the new ${label}.`
        );
        return;
      }
    }

    // ONE row: every ticked role is saved in its role_id ("1,7").
    const body = {
      companyIds: form.companyIds.map(Number),
      plantIds: form.plantIds.map(Number),
      empCode: Number(form.empCode),
      roleIds: form.roleIds.map(Number),
      categoryIds: form.categoryIds.map(Number),
      subCategoryIds: form.subCategoryIds.map(Number),
      status: editing ? form.status : 1,
    };

    if (editing) {
      // UPDATE asks first, listing each changed field FROM → TO; Cancel sends nothing.
      const companyName = (id) => labelOf(companyOptions, id);
      const plantCode = (id) => str(plants.find((p) => str(p.plantId) === str(id))?.plantCode ?? id);
      const catName = (id) => str(categories.find((c) => str(c.id) === str(id))?.name ?? id);
      const subName = (id) => str(subCategories.find((s) => str(s.id) === str(id))?.name ?? id);
      const list = (fn) => (v) => (Array.isArray(v) && v.length ? v.map(fn).join(", ") : "-");
      const ok = await confirmMasterUpdate(
        { ...editing, roleIds: rowRoles(editing) },
        body,
        {
          labels: {
            companyIds: "Company", plantIds: "Plant", empCode: "Employee", roleIds: "Role",
            categoryIds: "Category", subCategoryIds: "Sub Category", status: "Status",
          },
          show: {
            companyIds: list(companyName),
            plantIds: list(plantCode),
            empCode: (v) => labelOf(employeeOptions, v),
            roleIds: list(roleName),
            categoryIds: list(catName),
            subCategoryIds: list(subName),
            status: (v) => (Number(v) === 1 ? "Active" : "Inactive"),
          },
          what: `login access of ${editing.employeeName || editing.empCode}`,
        }
      );
      if (!ok) return;
    }

    setSaving(true);
    setError("");
    try {
      const res = editing ? await updateLoginAccess(editing.id, body) : await saveLoginAccess(body);
      if (!res?.success) {
        // The backend's own message: plant of another company, sub category of another category,
        // inactive role / category, role already in another row of this employee …
        await warnAlert("Could not save", res?.message || "The login access could not be saved.");
        return;
      }
      await loadRows();
      closeForm();
      savedToast(editing ? "Login access updated successfully" : "Login access added successfully");
    } catch {
      await warnAlert("Could not reach the server", "Check that the backend is running, then try again.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    // No key: the table numbers a "SR. NO" column from the row's position.
    // Order: Company -> Plant -> Employee (code, name) -> Category -> Sub Category -> Role.
    { label: "SR. NO", width: 80 },
    // Widths are minimums: the list columns get the most room, and the rest of the row grows
    // in height to fit the full lists (autoRowHeight below).
    { key: "companyText", label: "COMPANY", width: 220, render: (r) => listCell(r.companyText) },
    { key: "plantText", label: "PLANT", width: 220, render: (r) => listCell(r.plantText) },
    { key: "empCode", label: "EMP CODE" },
    { key: "employeeName", label: "EMPLOYEE NAME", render: (r) => <span>{dash(r.employeeName)}</span> },
    { key: "categoryText", label: "CATEGORY", width: 240, render: (r) => listCell(r.categoryText) },
    { key: "subCategoryText", label: "SUB CATEGORY", width: 300, render: (r) => listCell(r.subCategoryText) },
    { key: "roleText", label: "ROLE", width: 180, render: (r) => listCell(r.roleText) },
    { key: "status", label: "STATUS", render: (r) => statusCell(r.status) },
    {
      label: "ACTION",
      render: (r) => (
        <div className="flex h-full items-center gap-3">
          <button onClick={() => onEdit(r)} title="Edit" className="text-[#3482AE] hover:text-[#2a6d8f]">
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const noSubs = form.categoryIds.length > 0 && subCategoryOptions.length === 0;

  return (
    <MasterCard title="Login Access" onAdd={openAdd}>

      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:w-[40rem]">
        <div>
          <label className={labelCls}>Company</label>
          <CheckMultiSelect
            options={companyOptions}
            values={filterCompanies}
            onChange={setFilterCompanies}
            noun="companies"
            placeholder="All Companies"
          />
        </div>
        <div>
          <label className={labelCls}>Role</label>
          <CheckMultiSelect
            options={filterRoleOptions}
            values={filterRoles}
            onChange={setFilterRoles}
            noun="roles"
            placeholder="All Roles"
          />
        </div>
      </div>

      <Modal open={showForm} title={editing ? "Edit Login Access" : "Add Login Access"} barColor={SIDEBAR_COLOR} onClose={closeForm}>
        <form onSubmit={onSubmit} className="p-4 sm:p-6">
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          {notice && <p className="mb-3 rounded border border-[#3482AE]/30 bg-[#e0f0fa] px-3 py-2 text-sm text-[#1f5f80]">{notice}</p>}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-5">
            <div>
              <label className={labelCls}>Company <span className="text-red-500">*</span></label>
              <CheckMultiSelect options={companyOptions} values={form.companyIds}
                onChange={setCompanyIds}
                noun="companies"
                placeholder="Select Company(s)" />
            </div>
            <div>
              <label className={labelCls}>Plant <span className="text-red-500">*</span></label>
              <CheckMultiSelect options={plantOptions} values={form.plantIds}
                onChange={(v) => setForm((f) => ({ ...f, plantIds: v }))}
                noun="plants"
                placeholder={form.companyIds.length ? "Select Plant(s)" : "Select a company first"}
                disabled={!form.companyIds.length} />
            </div>
            <div>
              <label className={labelCls}>Employee <span className="text-red-500">*</span></label>
              <SearchableSelect options={employeeOptions} value={form.empCode}
                onChange={onEmployeeChange} placeholder="Search by code or name" />
            </div>
            <div>
              <label className={labelCls}>Category <span className="text-red-500">*</span></label>
              <CheckMultiSelect options={categoryOptions} values={form.categoryIds}
                onChange={setCategoryIds}
                noun="categories"
                placeholder="Select Category(s)" />
            </div>
            <div>
              <label className={labelCls}>Sub Category {subCategoryOptions.length > 0 && <span className="text-red-500">*</span>}</label>
              <CheckMultiSelect options={subCategoryOptions} values={form.subCategoryIds}
                onChange={(v) => setForm((f) => ({ ...f, subCategoryIds: v }))}
                noun="sub categories"
                placeholder={!form.categoryIds.length ? "Select a category first" : noSubs ? "No sub categories" : "Select Sub Category(s)"}
                disabled={!form.categoryIds.length || noSubs} />
            </div>
            <div>
              <label className={labelCls}>Role <span className="text-red-500">*</span></label>
              {/* Tick one or many — all saved in this ONE row (role_id "1,7"); the row's roles are
                  listed first. Ticking ADMIN also ticks REPORT-VIEWER (can be unticked). */}
              <CheckMultiSelect options={roleOptions} values={form.roleIds}
                onChange={setRoleIds}
                noun="roles"
                placeholder="Select Role(s)"
                selectedFirst />
            </div>
            {editing && (
              <div>
                <label className={labelCls}>Status</label>
                <SearchableSelect
                  options={[{ value: 1, label: "Active" }, { value: 0, label: "Inactive" }]}
                  value={form.status}
                  onChange={(v) => setForm((f) => ({ ...f, status: v === "" ? 1 : Number(v) }))}
                  placeholder="Select Status"
                />
              </div>
            )}
          </div>

          <FormButtons saving={saving} editing={!!editing} onCancel={closeForm} />
        </form>
      </Modal>

      <div className="mt-3">
        {/* autoRowHeight: each row grows to show every plant / category / sub category in full. */}
        <DataTable data={shown} columns={columns} loading={loading} reportTitle="Login Access" autoRowHeight exportsInToolbar />
      </div>
    </MasterCard>
  );
}
