"use client";

import { useState, useEffect } from "react";
import DataTable from "@/components/ui/common/DataTable";
import { getCompanyList } from "@/services/masterService";
import { MasterCard, unwrapList } from "./MasterParts";

/**
 * Company Master — db_all_master.company_mst via GET /companies. READ ONLY.
 *
 * Same table, same view and same table component as the AMS Company Master:
 * SR. NO + COMPANY NAME, with Excel / PDF / Print, search, filter, columns and density.
 * company_mst has one row per plant, so each company is listed once (active rows only).
 */
export default function CompanyMasterPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCompanyList()
      .then((res) => {
        const names = [
          ...new Set(unwrapList(res).map((r) => String(r.companyName ?? "").trim()).filter(Boolean)),
        ].sort();
        setRows(names.map((company_name) => ({ company_name })));
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    // No key: the table numbers a "SR. NO" column from the row's position.
    { label: "SR. NO", width: 80 },
    { key: "company_name", label: "COMPANY NAME" },
  ];

  return (
    <MasterCard title="Company Master">

      <div className="mt-3">
        <DataTable data={rows} columns={columns} loading={loading} reportTitle="Company Master" />
      </div>
    </MasterCard>
  );
}
