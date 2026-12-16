"use client";

import { useCallback, useEffect, useState } from "react";
import type { BasicReport } from "@/features/reports/types/reports.types";
import { formatCRC } from "@/features/sales/utils/format";

function getPresetRange(preset: "hoy" | "semana" | "mes" | "anio" | "todo"): {
  fechaDesde: string;
  fechaHasta: string;
} {
  const now = new Date();
  const toISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  if (preset === "todo") return { fechaDesde: "", fechaHasta: "" };
  const today = toISO(now);
  if (preset === "hoy") return { fechaDesde: today, fechaHasta: today };

  if (preset === "semana") {
    const start = new Date(now);
    const day = start.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diff);
    return { fechaDesde: toISO(start), fechaHasta: today };
  }

  if (preset === "mes") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { fechaDesde: toISO(start), fechaHasta: today };
  }

  const start = new Date(now.getFullYear(), 0, 1);
  return { fechaDesde: toISO(start), fechaHasta: today };
}

export default function ReportesPage() {
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [report, setReport] = useState<BasicReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async (desde: string, hasta: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (desde) qs.set("fechaDesde", desde);
      if (hasta) qs.set("fechaHasta", hasta);
      const query = qs.toString();
      const res = await fetch(`/api/reports/basic${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "No se pudo cargar el reporte.");
      }
      setReport(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando reporte.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport(fechaDesde, fechaHasta);
  }, [loadReport, fechaDesde, fechaHasta]);

  const applyPreset = (preset: "hoy" | "semana" | "mes" | "anio" | "todo") => {
    const range = getPresetRange(preset);
    setFechaDesde(range.fechaDesde);
    setFechaHasta(range.fechaHasta);
  };

  const buildExportUrl = (format: "xlsx" | "csv") => {
    const qs = new URLSearchParams({ format });
    if (fechaDesde) qs.set("fechaDesde", fechaDesde);
    if (fechaHasta) qs.set("fechaHasta", fechaHasta);
    return `/api/reports/export?${qs.toString()}`;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#161D17]">Reportes Básicos</h1>
          <p className="mt-1 text-sm text-[#546356]">
            Totales consolidados por período y exportación a Excel para Power BI.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={buildExportUrl("xlsx")}
            className="rounded-lg bg-[#00450D] px-4 py-2 text-sm font-medium text-white hover:bg-[#005B12]"
          >
            Exportar Excel (.xlsx)
          </a>
          <a
            href={buildExportUrl("csv")}
            className="rounded-lg border border-[#C0C9BB] bg-white px-4 py-2 text-sm font-medium text-[#161D17] hover:bg-[#F2F5EC]"
          >
            Exportar Ventas (.csv)
          </a>
        </div>
      </div>

      <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["hoy", "Hoy"],
              ["semana", "Esta semana"],
              ["mes", "Este mes"],
              ["anio", "Este año"],
              ["todo", "Histórico"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className="rounded-md border border-[#C0C9BB] bg-[#F7FBF1] px-3 py-1.5 text-xs font-medium text-[#161D17] hover:bg-[#ECF3E4]"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Desde</span>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-[#3B493D]">Hasta</span>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="rounded-md border border-[#C0C9BB] px-3 py-2 text-sm"
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-8 text-center text-sm text-[#546356]">
          Calculando métricas…
        </div>
      ) : report ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
            <p className="text-xs font-medium uppercase text-[#546356]">Total vendido</p>
            <p className="font-mono-num mt-2 text-2xl font-bold text-[#00450D]">
              {formatCRC(report.metrics.totalVendidoCRC)}
            </p>
            <p className="mt-1 text-xs text-[#546356]">
              Válidas: {report.metrics.conteosPorEstado.valida} · Anuladas:{" "}
              {report.metrics.conteosPorEstado.anulada} · Devueltas:{" "}
              {report.metrics.conteosPorEstado.devuelta}
            </p>
          </div>

          <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
            <p className="text-xs font-medium uppercase text-[#546356]">Ticket promedio</p>
            <p className="font-mono-num mt-2 text-2xl font-bold text-[#161D17]">
              {formatCRC(report.metrics.ticketPromedioCRC)}
            </p>
            <p className="mt-1 text-xs text-[#546356]">
              Venta máxima: {formatCRC(report.metrics.ventaMaximaCRC)}
            </p>
          </div>

          <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
            <p className="text-xs font-medium uppercase text-[#546356]">Compras del período</p>
            <p className="font-mono-num mt-2 text-2xl font-bold text-[#161D17]">
              {formatCRC(report.metrics.totalComprasCRC)}
            </p>
            <p className="mt-1 text-xs text-[#546356]">
              Gastos: {formatCRC(report.metrics.totalGastosCRC)}
            </p>
          </div>

          <div className="rounded-xl border border-[#C0C9BB]/70 bg-white p-4">
            <p className="text-xs font-medium uppercase text-[#546356]">Balance simple</p>
            <p className="font-mono-num mt-2 text-2xl font-bold text-[#161D17]">
              {formatCRC(report.metrics.balanceSimpleCRC)}
            </p>
            <p className="mt-1 text-xs text-[#9B4500]">
              Pendientes: {report.metrics.pendientesPago} ({formatCRC(report.metrics.pendientesPagoCRC)})
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
