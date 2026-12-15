"use client";

import type { SalesFiltersState } from "@/features/sales/hooks/useSales";

type Props = {
  filters: SalesFiltersState;
  onChange: (next: SalesFiltersState) => void;
  onApply: () => void;
  onReset: () => void;
  loading?: boolean;
};

export function SalesFilters({ filters, onChange, onApply, onReset, loading }: Props) {
  return (
    <form
      className="rounded-lg border border-slate-200 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onApply();
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Desde</span>
          <input
            type="date"
            value={filters.fechaDesde}
            onChange={(e) => onChange({ ...filters, fechaDesde: e.target.value })}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-700">Hasta</span>
          <input
            type="date"
            value={filters.fechaHasta}
            onChange={(e) => onChange({ ...filters, fechaHasta: e.target.value })}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm md:col-span-2">
          <span className="font-medium text-slate-700">N.º factura</span>
          <input
            type="text"
            placeholder="Ej: 1-20260315"
            value={filters.numeroFactura}
            onChange={(e) => onChange({ ...filters, numeroFactura: e.target.value })}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Aplicar filtros
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={loading}
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Limpiar
        </button>
        {loading && <span className="text-sm text-slate-500">Cargando…</span>}
      </div>
    </form>
  );
}
