import { reportsRepository } from "@/features/reports/repositories/reports.repository";
import type { BasicReport, BasicReportFilters } from "@/features/reports/types/reports.types";

function emptyMetrics(): BasicReport["metrics"] {
  return {
    totalVendidoCRC: 0,
    cantidadTransacciones: 0,
    ventaMaximaCRC: 0,
    ticketPromedioCRC: 0,
    // Placeholder explícito: módulo purchases no implementado aún (S4a solo lectura de sales).
    totalCompradoGastadoCRC: 0,
    // Placeholder explícito: cuentas por pagar no implementadas aún.
    pendientesPago: 0,
    conteosPorEstado: { valida: 0, anulada: 0, devuelta: 0 },
  };
}

export const reportsService = {
  /**
   * Calcula reporte básico D5.
   * - Si no se envían fechaDesde/fechaHasta, calcula sobre todas las ventas (rango global).
   * - Métricas monetarias (total/max/promedio) consideran SOLO ventas en estado "valida".
   * - Conteos por estado reportan valida/anulada/devuelta para contexto operativo.
   */
  async getBasicReport(filters: BasicReportFilters = {}): Promise<BasicReport> {
    const agg = await reportsRepository.aggregateSalesByEstado(filters);
    const metrics = emptyMetrics();

    for (const row of agg.byEstado) {
      if (row.estado === "valida" || row.estado === "anulada" || row.estado === "devuelta") {
        metrics.conteosPorEstado[row.estado] = row.count;
      }
      if (row.estado === "valida") {
        metrics.totalVendidoCRC = row.sumTotal;
        metrics.cantidadTransacciones = row.count;
        metrics.ventaMaximaCRC = row.maxTotal;
      }
    }

    metrics.ticketPromedioCRC =
      metrics.cantidadTransacciones > 0
        ? Math.round(metrics.totalVendidoCRC / metrics.cantidadTransacciones)
        : 0;

    return {
      range: {
        fechaDesde: filters.fechaDesde ?? null,
        fechaHasta: filters.fechaHasta ?? null,
      },
      metrics,
    };
  },
};
