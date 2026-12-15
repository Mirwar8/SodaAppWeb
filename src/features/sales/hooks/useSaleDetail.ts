"use client";

import { useCallback, useEffect, useState } from "react";
import type { Sale } from "@/features/sales/types/sales.types";
import { apiRequest, friendlyErrorMessage } from "@/features/sales/utils/api";

export function useSaleDetail(id: string | undefined) {
  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      setError("ID de venta inválido");
      setSale(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Sale>(`/api/sales/${encodeURIComponent(id)}`);
      setSale(data);
    } catch (err) {
      setError(friendlyErrorMessage(err));
      setSale(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return { sale, loading, error, refresh: load, setSale };
}
