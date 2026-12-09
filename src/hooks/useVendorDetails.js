"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getParam } from "@/lib/urlCrypto";
import { getVendorDetailsById } from "@/services/vendorRequestService";
import { fromDetail, unwrap } from "@/lib/vendorFields";

/**
 * Loads the vendor request named by the page's ?id= (encrypted) query parameter.
 * Replaces the JSP's localStorage "vendor_id" + vendorDetailsById().
 * Pages using this must be wrapped in <Suspense> (useSearchParams requirement).
 */
export function useVendorDetails() {
  const searchParams = useSearchParams();
  const id = getParam(searchParams, "id");
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!id) {
      setError("No vendor request selected.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = fromDetail(unwrap(await getVendorDetailsById(id)));
      if (!data) throw new Error("Vendor request not found.");
      setVendor(data);
    } catch (err) {
      setError(err.message || "Failed to load vendor request.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { reload(); }, [reload]);

  return { id, vendor, loading, error, reload };
}
