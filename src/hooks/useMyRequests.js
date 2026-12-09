"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getMyRequests } from "@/services/vendorRequestService";
import { flattenRequest, unwrap } from "@/lib/vendorFields";

/** The logged-in user's requests with a given status (0 pending, 1 approved, 2 rejected). */
export function useMyRequests(status) {
  const { user } = useAuth();
  const empCode = user?.global_emp_code;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!empCode) return;
    setLoading(true);
    setError(null);
    try {
      const data = unwrap(await getMyRequests(empCode, status)) || [];
      setRows(data.map(flattenRequest));
    } catch (err) {
      setError(err.message || "Failed to load requests.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [empCode, status]);

  useEffect(() => { load(); }, [load]);

  return { rows, loading, error, reload: load };
}
