import { getDb } from "@/lib/mongodb/client";
import type { BasicReportFilters } from "@/features/reports/types/reports.types";

type SalesAggRow = {
  _id: string;
  count: number;
  sumTotal: number;
  maxTotal: number;
};

type SumRow = {
  _id: string | null;
  count: number;
  sumTotal: number;
};

export type SalesAggregateResult = {
  byEstado: Array<{ estado: string; count: number; sumTotal: number; maxTotal: number }>;
  purchasesSum: number;
  purchasesPendingCount: number;
  purchasesPendingCRC: number;
  expensesSum: number;
  expensesPendingCount: number;
  expensesPendingCRC: number;
  servicesPaidSum: number;
  servicesPendingCount: number;
  servicesPendingCRC: number;
};

function buildDateMatch(field: string, filters: BasicReportFilters): Record<string, unknown> {
  if (!filters.fechaDesde && !filters.fechaHasta) return {};
  const range: Record<string, string> = {};
  if (filters.fechaDesde) range.$gte = filters.fechaDesde;
  if (filters.fechaHasta) range.$lte = filters.fechaHasta;
  return { [field]: range };
}

export const reportsRepository = {
  async aggregateSalesByEstado(filters: BasicReportFilters = {}): Promise<SalesAggregateResult> {
    const db = await getDb();

    const salesMatch = buildDateMatch("fecha", filters);
    const salesPipeline = [
      ...(Object.keys(salesMatch).length > 0 ? [{ $match: salesMatch }] : []),
      {
        $group: {
          _id: "$estado",
          count: { $sum: 1 },
          sumTotal: { $sum: "$totalCRC" },
          maxTotal: { $max: "$totalCRC" },
        },
      },
    ];

    const purchasesMatch = buildDateMatch("date", filters);
    const purchasesPipeline = [
      ...(Object.keys(purchasesMatch).length > 0 ? [{ $match: purchasesMatch }] : []),
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          sumTotal: { $sum: "$totalPaidCRC" },
        },
      },
    ];

    const expensesMatch = buildDateMatch("date", filters);
    const expensesPipeline = [
      ...(Object.keys(expensesMatch).length > 0 ? [{ $match: expensesMatch }] : []),
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          sumTotal: { $sum: "$amountCRC" },
        },
      },
    ];

    const servicesPipeline = [
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          sumTotal: { $sum: "$amountCRC" },
        },
      },
    ];

    const [salesRows, purchaseRows, expenseRows, serviceRows] = await Promise.all([
      db.collection("sales").aggregate<SalesAggRow>(salesPipeline).toArray(),
      db.collection("purchases").aggregate<SumRow>(purchasesPipeline).toArray(),
      db.collection("expenses").aggregate<SumRow>(expensesPipeline).toArray(),
      db.collection("services").aggregate<SumRow>(servicesPipeline).toArray(),
    ]);

    let purchasesSum = 0;
    let purchasesPendingCount = 0;
    let purchasesPendingCRC = 0;
    for (const r of purchaseRows) {
      purchasesSum += r.sumTotal ?? 0;
      if (r._id === "pendiente") {
        purchasesPendingCount += r.count ?? 0;
        purchasesPendingCRC += r.sumTotal ?? 0;
      }
    }

    let expensesSum = 0;
    let expensesPendingCount = 0;
    let expensesPendingCRC = 0;
    for (const r of expenseRows) {
      expensesSum += r.sumTotal ?? 0;
      if (r._id === "pendiente") {
        expensesPendingCount += r.count ?? 0;
        expensesPendingCRC += r.sumTotal ?? 0;
      }
    }

    let servicesPaidSum = 0;
    let servicesPendingCount = 0;
    let servicesPendingCRC = 0;
    for (const r of serviceRows) {
      if (r._id === "pagado") {
        servicesPaidSum += r.sumTotal ?? 0;
      } else if (r._id === "pendiente") {
        servicesPendingCount += r.count ?? 0;
        servicesPendingCRC += r.sumTotal ?? 0;
      }
    }

    return {
      byEstado: salesRows.map((r) => ({
        estado: r._id ?? "desconocido",
        count: r.count ?? 0,
        sumTotal: r.sumTotal ?? 0,
        maxTotal: r.maxTotal ?? 0,
      })),
      purchasesSum,
      purchasesPendingCount,
      purchasesPendingCRC,
      expensesSum,
      expensesPendingCount,
      expensesPendingCRC,
      servicesPaidSum,
      servicesPendingCount,
      servicesPendingCRC,
    };
  },
};
