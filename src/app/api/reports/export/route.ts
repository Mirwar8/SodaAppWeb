import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";
import { parseReportExportFilters, ValidationError } from "@/features/reports/schemas/reports.schema";
import { salesService } from "@/features/sales/services/sales.service";
import { exportToCsv, type ExportColumn } from "@/lib/excel/export";
import type { Sale } from "@/features/sales/types/sales.types";

function errorResponse(error: unknown) {
  if (isAuthError(error)) {
    const { status, body } = authErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  return NextResponse.json({ error: "Internal Server Error", code: "INTERNAL_ERROR" }, { status: 500 });
}

const SALES_EXPORT_COLUMNS: ExportColumn<Sale>[] = [
  { key: "id", header: "ID" },
  { key: "numeroFactura", header: "N.º Factura" },
  { key: "fecha", header: "Fecha" },
  { key: "hora", header: "Hora" },
  { key: "horaReportada", header: "Hora Reportada" },
  { key: "totalCRC", header: "Total (CRC)" },
  { key: "metodoPago", header: "Método de Pago" },
  { key: "estado", header: "Estado" },
  { key: "vendedorId", header: "ID Vendedor" },
  { key: "vendedorNombre", header: "Nombre Vendedor" },
  { key: "nota", header: "Nota" },
  { key: "createdAt", header: "Creado en" },
];

/**
 * GET /api/reports/export
 * Exporta datos de ventas (module=sales) en formato CSV robusto (UTF-8 con BOM) para Excel / Power BI.
 * Requiere permiso sales:export (admin / economista).
 */
export async function GET(request: Request) {
  try {
    await requirePermission("sales:export");

    const url = new URL(request.url);
    const filters = parseReportExportFilters(url.searchParams);

    const sales = await salesService.listSales({
      fechaDesde: filters.fechaDesde,
      fechaHasta: filters.fechaHasta,
    });

    const csvContent = exportToCsv(sales, SALES_EXPORT_COLUMNS);

    const todayStr = new Date().toISOString().slice(0, 10);
    const filename = `ventas_export_${todayStr}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
