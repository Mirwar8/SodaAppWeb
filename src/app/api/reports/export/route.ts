import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { requirePermission } from "@/lib/auth/session";
import { apiErrorResponse } from "@/lib/api/error-handler";
import { parseReportExportFilters } from "@/features/reports/schemas/reports.schema";
import { salesService } from "@/features/sales/services/sales.service";
import { purchasesService } from "@/features/purchases/services/purchases.service";
import { expensesService } from "@/features/expenses/services/expenses.service";
import { servicesService } from "@/features/services/services/services.service";
import { menuService } from "@/features/menu/services/menu.service";
import {
  exportToCsv,
  exportWorkbookToBuffer,
  type ExcelSheetSpec,
  type ExportColumn,
} from "@/lib/excel/export";
import type { Sale } from "@/features/sales/types/sales.types";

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
 * - format=xlsx (default): Libro Excel (.xlsx) multi-hoja para Power BI (Ventas, Compras, Detalle_Compras, Gastos, Servicios, Productos).
 * - format=csv: CSV UTF-8 con BOM solo de ventas.
 */
export async function GET(request: Request) {
  try {
    await requirePermission("sales:export");

    const url = new URL(request.url);
    const filters = parseReportExportFilters(url.searchParams);
    const format = url.searchParams.get("format")?.toLowerCase() === "csv" ? "csv" : "xlsx";
    const todayStr = new Date().toISOString().slice(0, 10);

    const sales = await salesService.listSales({
      fechaDesde: filters.fechaDesde,
      fechaHasta: filters.fechaHasta,
    });

    if (format === "csv") {
      const csvContent = exportToCsv(sales, SALES_EXPORT_COLUMNS);
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="ventas_export_${todayStr}.csv"`,
        },
      });
    }

    const [purchases, expenses, services, products] = await Promise.all([
      purchasesService.listPurchases({
        fechaDesde: filters.fechaDesde,
        fechaHasta: filters.fechaHasta,
      }),
      expensesService.listExpenses({
        fechaDesde: filters.fechaDesde,
        fechaHasta: filters.fechaHasta,
      }),
      servicesService.listServices(),
      menuService.listAdminMenu(),
    ]);

    const purchaseDetailRows = purchases.flatMap((p) =>
      p.items.map((item, index) => ({
        purchaseId: p.id,
        fecha: p.date,
        proveedor: p.supplierName,
        linea: index + 1,
        producto: item.productName,
        cantidad: item.quantity ?? "",
        precioUnitarioCRC: item.unitPriceCRC ?? "",
        subtotalCRC: item.lineTotalCRC ?? "",
      })),
    );

    const sheets: ExcelSheetSpec[] = [
      {
        name: "Ventas",
        columns: SALES_EXPORT_COLUMNS as unknown as ExportColumn<Record<string, unknown>>[],
        rows: sales as unknown as Record<string, unknown>[],
      },
      {
        name: "Compras",
        columns: [
          { key: "id", header: "ID" },
          { key: "date", header: "Fecha" },
          { key: "supplierName", header: "Proveedor" },
          { key: "supplierInvoiceNumber", header: "N.º Factura Proveedor" },
          { key: "totalPaidCRC", header: "Total Pagado (CRC)" },
          { key: "paymentMethod", header: "Método de Pago" },
          { key: "status", header: "Estado" },
          { key: "note", header: "Nota" },
          { key: "createdAt", header: "Creado en" },
        ],
        rows: purchases as unknown as Record<string, unknown>[],
      },
      {
        name: "Detalle_Compras",
        columns: [
          { key: "purchaseId", header: "ID Compra" },
          { key: "fecha", header: "Fecha" },
          { key: "proveedor", header: "Proveedor" },
          { key: "linea", header: "Línea" },
          { key: "producto", header: "Producto" },
          { key: "cantidad", header: "Cantidad" },
          { key: "precioUnitarioCRC", header: "Precio Unitario (CRC)" },
          { key: "subtotalCRC", header: "Subtotal (CRC)" },
        ],
        rows: purchaseDetailRows,
      },
      {
        name: "Gastos",
        columns: [
          { key: "id", header: "ID" },
          { key: "date", header: "Fecha" },
          { key: "category", header: "Categoría" },
          { key: "description", header: "Descripción" },
          { key: "amountCRC", header: "Monto (CRC)" },
          { key: "paymentMethod", header: "Método de Pago" },
          { key: "status", header: "Estado" },
          { key: "note", header: "Nota" },
        ],
        rows: expenses as unknown as Record<string, unknown>[],
      },
      {
        name: "Servicios",
        columns: [
          { key: "id", header: "ID" },
          { key: "name", header: "Servicio" },
          { key: "provider", header: "Proveedor" },
          { key: "cutoffDate", header: "Fecha Corte" },
          { key: "paymentDate", header: "Fecha Pago" },
          { key: "amountCRC", header: "Monto (CRC)" },
          { key: "status", header: "Estado" },
          { key: "note", header: "Nota" },
        ],
        rows: services as unknown as Record<string, unknown>[],
      },
      {
        name: "Productos",
        columns: [
          { key: "id", header: "ID" },
          { key: "name", header: "Producto" },
          { key: "category", header: "Categoría" },
          { key: "priceCRC", header: "Precio (CRC)" },
          { key: "active", header: "Activo" },
        ],
        rows: products as unknown as Record<string, unknown>[],
      },
    ];

    const buffer = await exportWorkbookToBuffer(sheets);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="sodaops_export_${todayStr}.xlsx"`,
      },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
