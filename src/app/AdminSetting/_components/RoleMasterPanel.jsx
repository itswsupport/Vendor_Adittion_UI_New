"use client";

import { useState, useEffect, useCallback } from "react";
import { Pencil } from "lucide-react";
import DataTable from "@/components/ui/common/DataTable";
import Modal from "@/components/ui/common/Modal";
import SearchableSelect from "@/components/ui/common/SearchableSelect";
import { getRoleMasterList, saveRole, updateRole } from "@/services/settingService";
import { confirmMasterUpdate, savedToast, warnAlert } from "@/lib/masterAlerts";
import {
  MasterCard, FormButtons, statusCell, SIDEBAR_COLOR, labelCls, inputCls, unwrapList, norm,
} from "./MasterParts";

/**
 * Role Master — db_ems.vas_role_master, through the new backend. The roles Login Access gives.
 *   list   GET  /roles          -> [{ id, name, description, status, builtIn }]
 *   add    POST /roles          { name, description }          (saved Active, upper-case)
 *   edit   PUT  /roles/{id}     { name, description, status }
 *
 * Built-in roles (ADMIN, EMPLOYEE, CATEGOEY-HEAD, HIGHER-AUTHORITY, BUDGET-CONTROLLER, MD …)
 * decide which dashboard a user lands on, by NAME — so their name is locked; the description
 * and status can still change. The backend refuses a rename too.
 */
export default function RoleMasterPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  // null while adding; the row while editing.
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadRows = useCallback(() => {
    setLoading(true);
    return getRoleMasterList()
      .then((res) => setRows(unwrapList(res).slice().sort((a, b) => (a.id ?? 0) - (b.id ?? 0))))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setName("");
    setDescription("");
    setStatus(1);
    setError("");
  };

  const openAdd = () => {
    closeForm();
    setShowForm(true);
  };

  const onEdit = (row) => {
    setEditing(row);
    setName(row.name ?? "");
    setDescription(row.description ?? "");
    setStatus(row.status ?? 1);
    setError("");
    setShowForm(true);
  };

  const nameLocked = !!editing?.builtIn;

  const onSubmit = async (e) => {
    e.preventDefault();
    // Role names are stored upper-case, like the existing ones (HIGHER-AUTHORITY).
    const value = name.trim().toUpperCase();
    if (!value) return setError("Role name is required.");

    const clash = rows.find((r) => r.id !== editing?.id && norm(r.name) === norm(value));
    if (clash) return setError(`Role "${clash.name}" already exists.`);

    // A new role is always Active; only EDIT changes the status.
    const body = { name: value, description: description.trim() || value, status: editing ? status : 1 };

    if (editing) {
      // UPDATE asks first, listing each changed field FROM → TO; Cancel sends nothing.
      const ok = await confirmMasterUpdate(editing, body, {
        labels: { name: "Role Name", description: "Description", status: "Status" },
        show: { status: (v) => (Number(v) === 1 ? "Active" : "Inactive") },
        what: `role "${editing.name}"`,
      });
      if (!ok) return;
    }

    setSaving(true);
    setError("");
    try {
      const res = editing ? await updateRole(editing.id, body) : await saveRole(body);
      if (!res?.success) {
        await warnAlert("Could not save", res?.message || "The role could not be saved.");
        return;
      }
      closeForm();
      await loadRows();
      savedToast(res.message || (editing ? "Role updated successfully" : "Role added successfully"));
    } catch {
      await warnAlert("Could not reach the server", "Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    // No key: the table numbers a "SR. NO" column from the row's position.
    { label: "SR. NO", width: 80 },
    { key: "name", label: "ROLE NAME" },
    { key: "description", label: "DESCRIPTION", render: (r) => <span>{r.description || "-"}</span> },
    { key: "status", label: "STATUS", render: (r) => statusCell(r.status) },
    {
      label: "ACTION",
      render: (r) => (
        <div className="flex h-full items-center gap-3">
          {/* Edit only — no delete: a role no longer wanted is made Inactive instead. */}
          <button onClick={() => onEdit(r)} title="Edit" className="text-[#3482AE] hover:text-[#2a6d8f]">
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <MasterCard title="Role Master" onAdd={openAdd}>

      <Modal open={showForm} title={editing ? "Edit Role" : "Add Role"} barColor={SIDEBAR_COLOR} onClose={closeForm}>
        <form onSubmit={onSubmit} className="p-4 sm:p-6">
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

          {/* ADD has no Status — a new role is always Active. EDIT can make it Inactive. */}
          <div className={`grid grid-cols-1 ${editing ? "md:grid-cols-3" : "md:grid-cols-2"} gap-x-4 gap-y-5`}>
            <div>
              <label className={labelCls}>Role Name <span className="text-red-500">*</span></label>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100}
                placeholder="e.g. PURCHASE-HEAD" className={`${inputCls} uppercase`} disabled={nameLocked} autoFocus />
              {nameLocked && (
                <p className="mt-1 text-[11px] text-gray-500 normal-case">
                  Built-in role — its name decides the user&apos;s dashboard and cannot change.
                </p>
              )}
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={255}
                placeholder="Optional note" className={inputCls} />
            </div>
            {editing && (
              <div>
                <label className={labelCls}>Status</label>
                <SearchableSelect
                  options={[{ value: 1, label: "Active" }, { value: 0, label: "Inactive" }]}
                  value={status}
                  onChange={(v) => setStatus(v === "" ? 1 : Number(v))}
                  placeholder="Select Status"
                />
                <p className="mt-1 text-[11px] text-gray-500 normal-case">Inactive roles are not offered in Login Access.</p>
              </div>
            )}
          </div>

          <FormButtons saving={saving} editing={!!editing} onCancel={closeForm} />
        </form>
      </Modal>

      <div className="mt-3">
        <DataTable data={rows} columns={columns} loading={loading} reportTitle="Role Master" />
      </div>
    </MasterCard>
  );
}
