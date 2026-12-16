"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BasicReport } from "@/features/reports/types/reports.types";
import type { AuditLog } from "@/features/audit/types/audit.types";
import { formatCRC } from "@/features/sales/utils/format";
import { hasPermission } from "@/lib/auth/permissions";
import type { UserRole } from "@/lib/auth/types";

export default function AdminHomePage() {
  const [report, setReport] = useState<BasicReport | null>(null);
  const [audit, setAudit] = useState<AuditLog[]>([]);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const meJson = (await meRes.json().catch(() => ({}))) as {
          data?: { user?: { role?: UserRole } };
        };
        const userRole = meJson.data?.user?.role ?? null;
        if (active) setRole(userRole);

        if (userRole && hasPermission(userRole, "reports:read")) {
          const repRes = await fetch("/api/reports/basic", { cache: "no-store" });
          if (repRes.ok) {
            const repJson = (await repRes.json()) as { data: BasicReport };
            if (active) setReport(repJson.data);
          }
        }

        if (userRole && hasPermission(userRole, "audit:read")) {
          const audRes = await fetch("/api/audit?limit=8", { cache: "no-store" });
          if (audRes.ok) {
            const audJson = (await audRes.json()) as { data: AuditLog[] };
            if (active) setAudit(audJson.data ?? []);
          }
        }
      } catch {
        if (active) setError("No se pudo cargar el resumen del dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#161D17]">
            Dashboard · SodaOps
          </h1>
          <p className="mt-1 text-sm text-[#546356]">
            Resumen operativo y financiero (cálculos básicos en CRC; análisis profundo en Power BI).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {role && hasPermission(role, "sales:create") && (
            <Link
              href="/admin/ventas/nueva"
              className="rounded-lg bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12]"
            >
              Registrar venta
            </Link>
          )}
          {role && hasPermission(role, "purchases:create") && (
            <Link
              href="/admin/compras"
              className="rounded-lg border border-[#C0C9BB] bg-white px-4 py-2 text-sm font-medium text-[#161D17] hover:bg-[#F2F5EC]"
            >
              Registrar compra
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-[#C0C9BB]/60 bg-white" />
          ))}
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
              <p className="text-xs font-medium uppercase text-[#546356]">Ventas válidas</p>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#00450D]">
                {formatCRC(report.metrics.totalVendidoCRC)}
              </p>
              <p className="mt-1 text-xs text-[#546356]">
                {report.metrics.cantidadTransacciones} transacciones · Prom.{" "}
                {formatCRC(report.metrics.ticketPromedioCRC)}
              </p>
            </div>

            <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
              <p className="text-xs font-medium uppercase text-[#546356]">Compras + Gastos</p>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#161D17]">
                {formatCRC(report.metrics.totalCompradoGastadoCRC)}
              </p>
              <p className="mt-1 text-xs text-[#546356]">
                Compras: {formatCRC(report.metrics.totalComprasCRC)} · Gastos:{" "}
                {formatCRC(report.metrics.totalGastosCRC)}
              </p>
            </div>

            <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
              <p className="text-xs font-medium uppercase text-[#546356]">Balance simple</p>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#161D17]">
                {formatCRC(report.metrics.balanceSimpleCRC)}
              </p>
              <p className="mt-1 text-xs text-[#546356]">
                Informativo (Ventas − Compras − Gastos)
              </p>
            </div>

            <div className="rounded-xl border border-[#9B4500]/30 bg-white p-4">
              <p className="text-xs font-medium uppercase text-[#9B4500]">Pendientes por pagar</p>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#9B4500]">
                {formatCRC(report.metrics.pendientesPagoCRC)}
              </p>
              <p className="mt-1 text-xs text-[#546356]">
                {report.metrics.pendientesPago} obligaciones pendientes
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            Nota: La rentabilidad neta y COGS real por ingrediente se calculan en Power BI una vez consolidado el inventario/recetas.
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-6">
          <p className="text-sm text-[#3B493D]">
            Bienvenido al panel operativo. Usa el menú lateral para registrar ventas o compras según tus permisos.
          </p>
        </div>
      )}

      {audit.length > 0 && (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-[#161D17]">
            Actividad reciente (auditoría)
          </h2>
          <ul className="mt-3 divide-y divide-[#C0C9BB]/40 text-sm">
            {audit.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-[#161D17]">{entry.summary}</span>
                <span className="font-mono-num text-xs text-[#546356]">
                  {entry.actorName ?? entry.actorId} · {entry.createdAt.slice(0, 16).replace("T", " ")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
