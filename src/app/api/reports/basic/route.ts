import { NextResponse } from "next/server";
import { authErrorToResponse, isAuthError } from "@/lib/auth/errors";
import { requirePermission } from "@/lib/auth/session";
import { parseBasicReportFilters, ValidationError } from "@/features/reports/schemas/reports.schema";
import { reportsService } from "@/features/reports/services/reports.service";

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

/**
 * GET /api/reports/basic
 * Reporte básico D5 (solo lectura).
 * Query params opcionales: fechaDesde, fechaHasta (YYYY-MM-DD).
 * - Si se omiten ambos, se calcula sobre todas las ventas (rango global).
 * - Si se envía solo uno, se aplica como límite abierto en ese extremo.
 * Requiere permiso reports:read (admin/economista según D4).
 */
export async function GET(request: Request) {
  try {
    await requirePermission("reports:read");
    const url = new URL(request.url);
    const filters = parseBasicReportFilters(url.searchParams);
    const report = await reportsService.getBasicReport(filters);
    return NextResponse.json({ data: report }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
