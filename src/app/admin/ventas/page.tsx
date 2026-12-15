"use client";

import Link from "next/link";
import { SalesFilters } from "@/features/sales/components/SalesFilters";
import { SalesTable } from "@/features/sales/components/SalesTable";
import { useSales } from "@/features/sales/hooks/useSales";

export default function VentasPage() {
  const { sales, loading, error, filters, setFilters, applyFilters, resetFilters, refresh } = useSales();

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Ventas</h1>
          <p className="mt-1 text-sm text-slate-600">
            Registro y consulta de ventas de la soda.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Actualizar
          </button>
          <Link
            href="/admin/ventas/nueva"
            className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Nueva venta
          </Link>
        </div>
      </div>

      <SalesFilters
        filters={filters}
        onChange={setFilters}
        onApply={applyFilters}
        onReset={resetFilters}
        loading={loading}
      />

      {error && (
        <div
          className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <p className="font-medium">No se pudieron cargar las ventas.</p>
          <p className="mt-1">{error}</p>
          <p className="mt-2 text-xs text-rose-700">
            Si el mensaje indica que no estás autenticado o no tienes permisos, inicia sesión con un usuario autorizado (la autenticación real está pendiente).
          </p>
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">Cargando ventas…</p>
        </div>
      ) : (
        <SalesTable sales={sales} />
      )}
    </section>
  );
}
