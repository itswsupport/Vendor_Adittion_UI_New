"use client";

import { useState, useEffect, useMemo } from "react";
import DataTable from "@/components/ui/common/DataTable";
import SearchableSelect from "@/components/ui/common/SearchableSelect";
import { getPlantList } from "@/services/masterService";
import { MasterCard, labelCls, unwrapList } from "./MasterParts";

/**
 * Plant Master — db_all_master.plant_mst via GET /plants. READ ONLY.
 *
 * Company → plant: every plant row carries its company (company_id + company_name), so the
 * Company select is built from those same rows and narrows the table to that company's plants.
 * It is a shared master other applications maintain, so nothing is added or edited here.
 */
export default function PlantMasterPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  // "" = every company; otherwise the company_id as a string.
  const [companyId, setCompanyId] = useState("");

  useEffect(() => {
    getPlantList()
      .then((res) =>
        setRows(
          unwrapList(res).map((p) => ({
            id: p.plantId,
            company_id: p.companyId == null ? "" : String(p.companyId),
            company_name: p.companyName ?? "",
            plant_code: p.plantCode ?? "",
            plant_name: p.plantName ?? "",
          }))
        )
      )
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  // One option per company, in company_id order (as the table is sorted).
  const companyOptions = useMemo(() => {
    const byId = new Map();
    rows.forEach((r) => r.company_id && !byId.has(r.company_id) && byId.set(r.company_id, r.company_name));
    return [...byId].map(([value, label]) => ({ value, label }));
  }, [rows]);

  const shown = companyId ? rows.filter((r) => r.company_id === companyId) : rows;

  const columns = [
    // No key: the table numbers a "SR. NO" column from the row's position.
    { label: "SR. NO", width: 80 },
    { key: "company_name", label: "COMPANY NAME" },
    { key: "plant_code", label: "PLANT CODE" },
    { key: "plant_name", label: "PLANT NAME" },
  ];

  return (
    <MasterCard title="Plant Master">

      <div className="mt-3 w-full sm:w-80">
        <label className={labelCls}>Company</label>
        <SearchableSelect
          options={[{ value: "", label: "All Companies" }, ...companyOptions]}
          value={companyId}
          onChange={(v) => setCompanyId(v ?? "")}
          placeholder="All Companies"
        />
      </div>

      <div className="mt-3">
        <DataTable data={shown} columns={columns} loading={loading} reportTitle="Plant Master" />
      </div>
    </MasterCard>
  );
}
