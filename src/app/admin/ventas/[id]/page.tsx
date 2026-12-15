"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { SaleDetail } from "@/features/sales/components/SaleDetail";
import { useSaleDetail } from "@/features/sales/hooks/useSaleDetail";

export default function VentaDetallePage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : undefined;
  const { sale, loading, error, refresh, setSale } = useSaleDetail(id);

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            <Link href="/admin/ventas" className="hover:underline">
              Ventas
            </Link>{" "}
            / Detalle
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Detalle de venta</h1>
          <p className="mt-1 text-sm text-slate-600">
            Consulta la información de la venta y realiza acciones administrativas.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Actualizar
          </button>
          <Link
            href="/admin/ventas"
            className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Volver a la lista
          </Link>
        </div>
      </div>

      {loading && (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">Cargando venta…</p>
        </div>
      )}

      {!loading && error && (
        <div
          className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <p className="font-medium">No se pudo cargar la venta.</p>
          <p className="mt-1">{error}</p>
          <p className="mt-2 text-xs text-rose-700">
            Si ves 401/403, es esperado mientras la autenticación real no esté configurada o si tu rol no tiene permiso.
          </p>
        </div>
      )}

      {!loading && !error && sale && <SaleDetail sale={sale} onUpdated={setSale} />}
    </section>
  );
}
