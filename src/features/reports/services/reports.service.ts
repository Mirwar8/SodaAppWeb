import { reportsRepository } from "@/features/reports/repositories/reports.repository";
import type { BasicReport, BasicReportFilters } from "@/features/reports/types/reports.types";

function emptyMetrics(): BasicReport["metrics"] {
  return {
    totalVendidoCRC: 0,
    cantidadTransacciones: 0,
    ventaMaximaCRC: 0,
    ticketPromedioCRC: 0,
    totalComprasCRC: 0,
    totalGastosCRC: 0,
    totalServiciosPagadosCRC: 0,
    totalCompradoGastadoCRC: 0,
    balanceSimpleCRC: 0,
    pendientesPago: 0,
    pendientesPagoCRC: 0,
    conteosPorEstado: { valida: 0, anulada: 0, devuelta: 0 },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const reportsService = {
  async getBasicReport(filters: BasicReportFilters = {}): Promise<BasicReport> {
    const agg = await reportsRepository.aggregateSalesByEstado(filters);
    const metrics = emptyMetrics();

    for (const row of agg.byEstado) {
      if (row.estado === "valida" || row.estado === "anulada" || row.estado === "devuelta") {
        metrics.conteosPorEstado[row.estado] = row.count;
      }
      if (row.estado === "valida") {
        metrics.totalVendidoCRC = round2(row.sumTotal);
        metrics.cantidadTransacciones = row.count;
        metrics.ventaMaximaCRC = round2(row.maxTotal);
      }
    }

    metrics.ticketPromedioCRC =
      metrics.cantidadTransacciones > 0
        ? round2(metrics.totalVendidoCRC / metrics.cantidadTransacciones)
        : 0;

    metrics.totalComprasCRC = round2(agg.purchasesSum);
    metrics.totalGastosCRC = round2(agg.expensesSum);
    metrics.totalServiciosPagadosCRC = round2(agg.servicesPaidSum);
    metrics.totalCompradoGastadoCRC = round2(
      agg.purchasesSum + agg.expensesSum + agg.servicesPaidSum,
    );
    metrics.balanceSimpleCRC = round2(
      metrics.totalVendidoCRC - agg.purchasesSum - agg.expensesSum,
    );
    metrics.pendientesPago =
      agg.purchasesPendingCount + agg.expensesPendingCount + agg.servicesPendingCount;
    metrics.pendientesPagoCRC = round2(
      agg.purchasesPendingCRC + agg.expensesPendingCRC + agg.servicesPendingCRC,
    );

    return {
      range: {
        fechaDesde: filters.fechaDesde ?? null,
        fechaHasta: filters.fechaHasta ?? null,
      },
      metrics,
    };
  },
};
