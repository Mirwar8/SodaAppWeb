"use client";

import { useCallback, useEffect, useState } from "react";
import type { Sale, SaleListFilters } from "@/features/sales/types/sales.types";
import { apiRequest, friendlyErrorMessage } from "@/features/sales/utils/api";

export type SalesFiltersState = {
  fechaDesde: string;
  fechaHasta: string;
  numeroFactura: string;
};

export const emptySalesFilters: SalesFiltersState = {
  fechaDesde: "",
  fechaHasta: "",
  numeroFactura: "",
};

function buildQuery(filters: SalesFiltersState): string {
  const params = new URLSearchParams();
  if (filters.fechaDesde) params.set("fechaDesde", filters.fechaDesde);
  if (filters.fechaHasta) params.set("fechaHasta", filters.fechaHasta);
  if (filters.numeroFactura.trim()) params.set("numeroFactura", filters.numeroFactura.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useSales(initialFilters: SalesFiltersState = emptySalesFilters) {
  const [filters, setFilters] = useState<SalesFiltersState>(initialFilters);
  const [applied, setApplied] = useState<SalesFiltersState>(initialFilters);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (next: SalesFiltersState) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<Sale[]>(`/api/sales${buildQuery(next)}`);
      setSales(data);
    } catch (err) {
      setError(friendlyErrorMessage(err));
      setSales([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(applied);
  }, [applied, load]);

  const applyFilters = useCallback(() => {
    const next = { ...filters, numeroFactura: filters.numeroFactura.trim() };
    setFilters(next);
    setApplied(next);
  }, [filters]);

  const resetFilters = useCallback(() => {
    setFilters(emptySalesFilters);
    setApplied(emptySalesFilters);
  }, []);

  const refresh = useCallback(() => {
    void load(applied);
  }, [applied, load]);

  return { sales, loading, error, filters, setFilters, applyFilters, resetFilters, refresh };
}
