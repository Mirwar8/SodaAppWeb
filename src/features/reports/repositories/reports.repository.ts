import { getDb } from "@/lib/mongodb/client";
import type { BasicReportFilters } from "@/features/reports/types/reports.types";

type SalesAggRow = {
  _id: string;
  count: number;
  sumTotal: number;
  maxTotal: number;
};

export type SalesAggregateResult = {
  byEstado: Array<{ estado: string; count: number; sumTotal: number; maxTotal: number }>;
};

/**
 * Agrega ventas por estado dentro de un rango de fechas (YYYY-MM-DD).
 * Solo lectura sobre la colección `sales`.
 */
export const reportsRepository = {
  async aggregateSalesByEstado(filters: BasicReportFilters = {}): Promise<SalesAggregateResult> {
    const db = await getDb();
    const col = db.collection("sales");

    const match: Record<string, unknown> = {};
    if (filters.fechaDesde || filters.fechaHasta) {
      const fecha: Record<string, string> = {};
      if (filters.fechaDesde) fecha.$gte = filters.fechaDesde;
      if (filters.fechaHasta) fecha.$lte = filters.fechaHasta;
      match.fecha = fecha;
    }

    const pipeline = [
      ...(Object.keys(match).length > 0 ? [{ $match: match }] : []),
      {
        $group: {
          _id: "$estado",
          count: { $sum: 1 },
          sumTotal: { $sum: "$totalCRC" },
          maxTotal: { $max: "$totalCRC" },
        },
      },
    ];

    const rows = (await col.aggregate(pipeline).toArray()) as SalesAggRow[];
    return {
      byEstado: rows.map((r) => ({
        estado: r._id ?? "desconocido",
        count: r.count ?? 0,
        sumTotal: r.sumTotal ?? 0,
        maxTotal: r.maxTotal ?? 0,
      })),
    };
  },
};
