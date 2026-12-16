"use client";

import Link from "next/link";
import type { Sale } from "@/features/sales/types/sales.types";
import {
  formatCRC,
  formatSaleDate,
  paymentMethodLabel,
  saleStatusClass,
  saleStatusLabel,
} from "@/features/sales/utils/format";

type Props = {
  sales: Sale[];
};

export function SalesTable({ sales }: Props) {
  if (sales.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm text-slate-600">No hay ventas para mostrar.</p>
        <p className="mt-1 text-xs text-slate-500">Ajusta los filtros o registra una nueva venta.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">N.º factura</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">Fecha / hora</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">Cliente</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">Total</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">Método</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">Estado</th>
            <th className="px-4 py-3 text-left font-semibold text-slate-700">Vendedor</th>
            <th className="px-4 py-3 text-right font-semibold text-slate-700">Acción</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sales.map((sale) => (
            <tr key={sale.id} className="hover:bg-slate-50">
              <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                {sale.numeroFactura}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                {formatSaleDate(sale.fecha, sale.hora)}
              </td>
              <td className="px-4 py-3 text-slate-700">
                <div className="flex flex-col">
                  <span>{sale.clienteSimbolico?.trim() ? sale.clienteSimbolico : "—"}</span>
                  {sale.items && sale.items.length > 0 && (
                    <span className="text-xs text-slate-500">
                      {sale.items.length} {sale.items.length === 1 ? "producto" : "productos"}
                    </span>
                  )}
                </div>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-900">{formatCRC(sale.totalCRC)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                {paymentMethodLabel(sale.metodoPago)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${saleStatusClass(sale.estado)}`}
                >
                  {saleStatusLabel(sale.estado)}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                {sale.vendedorNombre || sale.vendedorId || "-"}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <Link
                  href={`/admin/ventas/${sale.id}`}
                  className="text-sm font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700"
                >
                  Ver
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
