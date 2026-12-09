"use client";

import { useState, useEffect, useCallback } from "react";
import { Pencil } from "lucide-react";
import DataTable from "@/components/ui/common/DataTable";
import Modal from "@/components/ui/common/Modal";
import SearchableSelect from "@/components/ui/common/SearchableSelect";
import { getCategoryList, saveCategory, updateCategory } from "@/services/masterService";
import { confirmMasterUpdate, savedToast, warnAlert } from "@/lib/masterAlerts";
import {
  MasterCard, FormButtons, statusCell, SIDEBAR_COLOR, labelCls, inputCls, unwrapList, norm,
} from "./MasterParts";

/**
 * Category Master — db_ems.vas_category_mst, through the new backend.
 *   list   GET  /categories           -> [{ id, name, description, status }]
 *   add    POST /categories           { name, description }          (saved Active)
 *   edit   PUT  /categories/{id}      { name, description, status }
 *
 * A name already in the list (trimmed, case-insensitive) is refused here before saving; the
 * backend checks the same and answers 409 with its own message.
 *
 * Which approvers a request goes through is NOT set here: an Approver-1/2/3 with nobody active in
 * Login Access (for the category, sub category and plant) is skipped automatically.
 */
export default function CategoryMasterPanel() {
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
    return getCategoryList()
      .then((res) => setRows(unwrapList(res)))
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

  const onSubmit = async (e) => {
    e.preventDefault();
    const value = name.trim();
    if (!value) return setError("Category name is required.");

    const clash = rows.find((r) => r.id !== editing?.id && norm(r.name) === norm(value));
    if (clash) return setError(`Category "${clash.name}" already exists.`);

    // A new category is always Active; only EDIT changes the status.
    const body = { name: value, description: description.trim() || value, status: editing ? status : 1 };

    if (editing) {
      // UPDATE asks first, listing each changed field FROM → TO; Cancel sends nothing.
      const ok = await confirmMasterUpdate(editing, body, {
        labels: { name: "Category Name", description: "Description", status: "Status" },
        show: { status: (v) => (Number(v) === 1 ? "Active" : "Inactive") },
        what: `category "${editing.name}"`,
      });
      if (!ok) return;
    }

    setSaving(true);
    setError("");
    try {
      const res = editing ? await updateCategory(editing.id, body) : await saveCategory(body);
      if (!res?.success) {
        await warnAlert("Could not save", res?.message || "The category could not be saved.");
        return;
      }
      closeForm();
      await loadRows();
      savedToast(res.message || (editing ? "Category updated successfully" : "Category added successfully"));
    } catch {
      await warnAlert("Could not reach the server", "Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    // No key: the table numbers a "SR. NO" column from the row's position.
    { label: "SR. NO", width: 80 },
    { key: "name", label: "CATEGORY NAME" },
    { key: "description", label: "DESCRIPTION", render: (r) => <span>{r.description || "-"}</span> },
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

  return (
    <MasterCard title="Category Master" onAdd={openAdd}>

      <Modal open={showForm} title={editing ? "Edit Category" : "Add Category"} barColor={SIDEBAR_COLOR} onClose={closeForm}>
        <form onSubmit={onSubmit} className="p-4 sm:p-6">
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

          {/* ADD has no Status — a new category is always Active. EDIT can make it Inactive. */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-5">
            <div>
              <label className={labelCls}>Category Name <span className="text-red-500">*</span></label>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={255}
                placeholder="e.g. CAPITAL" className={inputCls} autoFocus />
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
              </div>
            )}
          </div>

          <FormButtons saving={saving} editing={!!editing} onCancel={closeForm} />
        </form>
      </Modal>

      <div className="mt-3">
        <DataTable data={rows} columns={columns} loading={loading} reportTitle="Category Master" />
      </div>
    </MasterCard>
  );
}
