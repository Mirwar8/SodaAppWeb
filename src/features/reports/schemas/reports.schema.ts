import type { BasicReportFilters } from "@/features/reports/types/reports.types";

export class ValidationError extends Error {
  readonly status = 400;
  readonly code = "VALIDATION_ERROR";

  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateYYYYMMDD(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map((n) => Number(n));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function parseDateField(value: string, field: string): string {
  if (!isValidDateYYYYMMDD(value)) {
    throw new ValidationError(`El campo '${field}' debe tener formato YYYY-MM-DD válido.`);
  }
  return value;
}

/**
 * Valida filtros de rango para reportes básicos.
 * Ambos parámetros son opcionales: si faltan, el reporte usa rango global (todas las ventas).
 */
export function parseBasicReportFilters(searchParams: URLSearchParams): BasicReportFilters {
  const fechaDesde = searchParams.get("fechaDesde")?.trim() || undefined;
  const fechaHasta = searchParams.get("fechaHasta")?.trim() || undefined;

  if (fechaDesde) parseDateField(fechaDesde, "fechaDesde");
  if (fechaHasta) parseDateField(fechaHasta, "fechaHasta");
  if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
    throw new ValidationError("'fechaDesde' no puede ser mayor que 'fechaHasta'.");
  }

  const filters: BasicReportFilters = {};
  if (fechaDesde) filters.fechaDesde = fechaDesde;
  if (fechaHasta) filters.fechaHasta = fechaHasta;
  return filters;
}

export type ReportExportFilters = BasicReportFilters & {
  module?: string;
};

export function parseReportExportFilters(searchParams: URLSearchParams): ReportExportFilters {
  const moduleParam = searchParams.get("module")?.trim() || "sales";
  if (moduleParam !== "sales") {
    throw new ValidationError("Módulo de exportación no soportado o inválido. Actualmente solo está disponible module=sales.");
  }

  const basicFilters = parseBasicReportFilters(searchParams);
  return {
    module: moduleParam,
    ...basicFilters,
  };
}
