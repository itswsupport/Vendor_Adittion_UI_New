"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Pencil } from "lucide-react";
import DataTable from "@/components/ui/common/DataTable";
import Modal from "@/components/ui/common/Modal";
import SearchableSelect from "@/components/ui/common/SearchableSelect";
import { getCategoryList, getSubCategoryList, saveSubCategory, updateSubCategory } from "@/services/masterService";
import { confirmMasterUpdate, savedToast, warnAlert } from "@/lib/masterAlerts";
import {
  MasterCard, FormButtons, statusCell, SIDEBAR_COLOR, labelCls, inputCls, unwrapList, norm,
} from "./MasterParts";

/**
 * Sub Category Master — db_ems.vas_sub_category_mst, each row under one category.
 *   list   GET  /sub-categories          -> [{ id, categoryId, categoryName, name, status }]
 *   add    POST /sub-categories          { categoryId, name }           (saved Active)
 *   edit   PUT  /sub-categories/{id}     { categoryId, name, status }
 *
 * Category-wise: the Category select above the table narrows it to one category's sub
 * categories. A name is a duplicate only within the same category (the same sub category may
 * exist under two categories); checked here and again by the backend (409).
 */
export default function SubCategoryMasterPanel() {
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  // Filter above the table; "" = every category.
  const [filterCategory, setFilterCategory] = useState("");

  const [showForm, setShowForm] = useState(false);
  // null while adding; the row while editing.
  const [editing, setEditing] = useState(null);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState(1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadRows = useCallback(() => {
    setLoading(true);
    return getSubCategoryList()
      .then((res) => setRows(unwrapList(res)))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRows();
    getCategoryList()
      .then((res) => setCategories(unwrapList(res)))
      .catch(() => setCategories([]));
  }, [loadRows]);

  // Every category for the filter; only Active ones (plus the row's own) for the form.
  const filterOptions = useMemo(
    () => [{ value: "", label: "All Categories" }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))],
    [categories]
  );
  const formOptions = useMemo(
    () =>
      categories
        .filter((c) => c.status === 1 || String(c.id) === String(editing?.categoryId))
        .map((c) => ({ value: String(c.id), label: c.name })),
    [categories, editing]
  );
  const categoryName = (id) => categories.find((c) => String(c.id) === String(id))?.name ?? "";

  // Category-wise: by category name, then sub category name.
  const shown = useMemo(
    () =>
      (filterCategory ? rows.filter((r) => String(r.categoryId) === filterCategory) : rows)
        .slice()
        .sort(
          (a, b) =>
            String(a.categoryName ?? "").localeCompare(String(b.categoryName ?? "")) ||
            String(a.name ?? "").localeCompare(String(b.name ?? ""))
        ),
    [rows, filterCategory]
  );

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setCategoryId("");
    setName("");
    setStatus(1);
    setError("");
  };

  const openAdd = () => {
    closeForm();
    // Pre-pick the category being filtered on, if any.
    setCategoryId(filterCategory);
    setShowForm(true);
  };

  const onEdit = (row) => {
    setEditing(row);
    setCategoryId(String(row.categoryId));
    setName(row.name ?? "");
    setStatus(row.status ?? 1);
    setError("");
    setShowForm(true);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const value = name.trim();
    if (!categoryId) return setError("Select a category.");
    if (!value) return setError("Sub category name is required.");

    const clash = rows.find(
      (r) => r.id !== editing?.id && String(r.categoryId) === String(categoryId) && norm(r.name) === norm(value)
    );
    if (clash) return setError(`"${clash.name}" already exists under ${categoryName(categoryId)}.`);

    // A new sub category is always Active; only EDIT changes the status.
    const body = { categoryId: Number(categoryId), name: value, status: editing ? status : 1 };

    if (editing) {
      // UPDATE asks first, listing each changed field FROM → TO; Cancel sends nothing.
      const ok = await confirmMasterUpdate(editing, body, {
        labels: { categoryId: "Category", name: "Sub Category Name", status: "Status" },
        show: {
          categoryId: categoryName,
          status: (v) => (Number(v) === 1 ? "Active" : "Inactive"),
        },
        what: `sub category "${editing.name}"`,
      });
      if (!ok) return;
    }

    setSaving(true);
    setError("");
    try {
      const res = editing ? await updateSubCategory(editing.id, body) : await saveSubCategory(body);
      if (!res?.success) {
        await warnAlert("Could not save", res?.message || "The sub category could not be saved.");
        return;
      }
      closeForm();
      await loadRows();
      savedToast(res.message || (editing ? "Sub category updated successfully" : "Sub category added successfully"));
    } catch {
      await warnAlert("Could not reach the server", "Check the connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    // No key: the table numbers a "SR. NO" column from the row's position.
    { label: "SR. NO", width: 80 },
    { key: "categoryName", label: "CATEGORY NAME" },
    { key: "name", label: "SUB CATEGORY NAME" },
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
    <MasterCard title="Sub Category Master" onAdd={openAdd}>

      <div className="mt-3 w-full sm:w-80">
        <label className={labelCls}>Category</label>
        <SearchableSelect
          options={filterOptions}
          value={filterCategory}
          onChange={(v) => setFilterCategory(v ?? "")}
          placeholder="All Categories"
        />
      </div>

      <Modal open={showForm} title={editing ? "Edit Sub Category" : "Add Sub Category"} barColor={SIDEBAR_COLOR} onClose={closeForm}>
        <form onSubmit={onSubmit} className="p-4 sm:p-6">
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          {formOptions.length === 0 && (
            <p className="mb-3 text-sm text-amber-600">No active categories — add one in Category Master first.</p>
          )}

          {/* ADD has no Status — a new sub category is always Active. EDIT can make it Inactive. */}
          <div className={`grid grid-cols-1 ${editing ? "md:grid-cols-3" : "md:grid-cols-2"} gap-x-4 gap-y-5`}>
            <div>
              <label className={labelCls}>Category <span className="text-red-500">*</span></label>
              <SearchableSelect
                options={formOptions}
                value={categoryId}
                onChange={(v) => setCategoryId(v ?? "")}
                placeholder="Select Category"
                disabled={formOptions.length === 0}
              />
            </div>
            <div>
              <label className={labelCls}>Sub Category Name <span className="text-red-500">*</span></label>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={255}
                placeholder="e.g. Machining" className={inputCls} />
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
        <DataTable data={shown} columns={columns} loading={loading} reportTitle="Sub Category Master" />
      </div>
    </MasterCard>
  );
}
