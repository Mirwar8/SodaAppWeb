"use client";

import { useState } from "react";
import type { Sale } from "@/features/sales/types/sales.types";
import { apiRequest, friendlyErrorMessage } from "@/features/sales/utils/api";
import {
  formatCRC,
  formatSaleDate,
  paymentMethodLabel,
  saleStatusClass,
  saleStatusLabel,
} from "@/features/sales/utils/format";

type Props = {
  sale: Sale;
  onUpdated: (sale: Sale) => void;
};

export function SaleDetail({ sale, onUpdated }: Props) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<"anular" | "devolver" | null>(null);

  const runAction = async (action: "anular" | "devolver") => {
    const label = action === "anular" ? "anular" : "marcar como devuelta";
    const reason = window.prompt(
      `Motivo para ${label} esta venta (opcional):`,
      "",
    );
    // Si el usuario cancela el prompt, no hacemos nada.
    if (reason === null) return;

    const confirmMsg =
      action === "anular"
        ? "¿Confirmas que deseas anular esta venta? Esta acción no se puede deshacer."
        : "¿Confirmas que deseas marcar esta venta como devuelta? Esta acción no se puede deshacer.";
    if (!window.confirm(confirmMsg)) return;

    setBusy(action);
    setActionError(null);
    setActionInfo(null);
    try {
      const body: { action: "anular" | "devolver"; reason?: string } = { action };
      const trimmed = reason.trim();
      if (trimmed) body.reason = trimmed;

      const updated = await apiRequest<Sale>(`/api/sales/${encodeURIComponent(sale.id)}`, {
        method: "DELETE",
        body: JSON.stringify(body),
      });
      onUpdated(updated);
      setActionInfo(
        action === "anular"
          ? "La venta fue anulada correctamente."
          : "La venta fue marcada como devuelta correctamente.",
      );
    } catch (err) {
      setActionError(friendlyErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const isFinal = sale.estado !== "valida";

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">N.º factura</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{sale.numeroFactura}</p>
          </div>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset ${saleStatusClass(sale.estado)}`}
          >
            {saleStatusLabel(sale.estado)}
          </span>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-slate-500">Fecha / hora</dt>
            <dd className="mt-1 text-sm text-slate-900">{formatSaleDate(sale.fecha, sale.hora)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Total</dt>
            <dd className="mt-1 text-sm text-slate-900">{formatCRC(sale.totalCRC)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Método de pago</dt>
            <dd className="mt-1 text-sm text-slate-900">{paymentMethodLabel(sale.metodoPago)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-500">Vendedor</dt>
            <dd className="mt-1 text-sm text-slate-900">
              {sale.vendedorNombre || sale.vendedorId || "-"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-slate-500">Nota</dt>
            <dd className="mt-1 text-sm text-slate-900">{sale.nota || <span className="text-slate-400">Sin nota</span>}</dd>
          </div>
        </dl>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <dl className="grid grid-cols-1 gap-4 text-xs text-slate-500 sm:grid-cols-2">
            <div>
              <dt className="font-medium">Creada</dt>
              <dd className="mt-1">
                {new Date(sale.createdAt).toLocaleString("es-CR")}
                {sale.createdBy ? ` · ${sale.createdBy}` : ""}
              </dd>
            </div>
            <div>
              <dt className="font-medium">Última actualización</dt>
              <dd className="mt-1">
                {new Date(sale.updatedAt).toLocaleString("es-CR")}
                {sale.updatedBy ? ` · ${sale.updatedBy}` : ""}
              </dd>
            </div>
            {sale.voidedAt && (
              <div className="sm:col-span-2">
                <dt className="font-medium">Cierre (anulación/devolución)</dt>
                <dd className="mt-1">
                  {new Date(sale.voidedAt).toLocaleString("es-CR")}
                  {sale.voidedBy ? ` · ${sale.voidedBy}` : ""}
                  {sale.voidReason ? ` · Motivo: ${sale.voidReason}` : ""}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Acciones de administración</h2>
        <p className="mt-1 text-sm text-slate-600">
          Anular o marcar como devuelta. Solo disponible para administradores (si no hay sesión real,
          la API responderá 401/403).
        </p>

        {isFinal && (
          <p className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Esta venta ya está en estado <span className="font-medium">{saleStatusLabel(sale.estado).toLowerCase()}</span> y no admite más acciones.
          </p>
        )}

        {actionError && (
          <div
            className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {actionError}
          </div>
        )}
        {actionInfo && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {actionInfo}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void runAction("anular")}
            disabled={isFinal || busy !== null}
            className="inline-flex items-center rounded-md border border-rose-300 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "anular" ? "Anulando…" : "Anular venta"}
          </button>
          <button
            type="button"
            onClick={() => void runAction("devolver")}
            disabled={isFinal || busy !== null}
            className="inline-flex items-center rounded-md border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "devolver" ? "Marcando devuelta…" : "Marcar como devuelta"}
          </button>
        </div>
      </div>
    </div>
  );
}
