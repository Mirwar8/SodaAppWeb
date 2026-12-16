import type {
  CreateSaleInput,
  PaymentMethod,
  SaleListFilters,
  UpdateSaleInput,
} from "@/features/sales/types/sales.types";

export class ValidationError extends Error {
  readonly status = 400;
  readonly code = "VALIDATION_ERROR";

  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

const PAYMENT_METHODS: readonly PaymentMethod[] = ["efectivo", "sinpe", "tarjeta", "otro"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
// numeroFactura: {consecutivo}-{YYYYMMDD} (ej: 1-20260315, 12-20260315)
const NUMERO_FACTURA_RE = /^\d+-\d{8}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function requireString(obj: Record<string, unknown>, field: string): string {
  const value = asTrimmedString(obj[field]);
  if (!value) throw new ValidationError(`El campo '${field}' es obligatorio.`);
  return value;
}

function optionalString(obj: Record<string, unknown>, field: string): string | undefined {
  const raw = obj[field];
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw !== "string") throw new ValidationError(`El campo '${field}' debe ser texto.`);
  const trimmed = raw.trim();
  return trimmed ? trimmed : undefined;
}

function optionalNullableString(obj: Record<string, unknown>, field: string): string | null | undefined {
  const raw = obj[field];
  if (raw === undefined) return undefined;
  if (raw === null || raw === "") return null;
  if (typeof raw !== "string") throw new ValidationError(`El campo '${field}' debe ser texto.`);
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
}

function isValidDateYYYYMMDD(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map((n) => Number(n));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isValidTimeHHmm(value: string): boolean {
  if (!TIME_RE.test(value)) return false;
  const [hh, mm] = value.split(":").map((n) => Number(n));
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

function parseDateField(value: string, field: string): string {
  if (!isValidDateYYYYMMDD(value)) {
    throw new ValidationError(`El campo '${field}' debe tener formato YYYY-MM-DD válido.`);
  }
  return value;
}

function parseHoraField(value: string | null | undefined, field = "hora"): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (!isValidTimeHHmm(value)) {
    throw new ValidationError(`El campo '${field}' debe tener formato HH:mm válido.`);
  }
  return value;
}

function parseTotalCRC(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ValidationError("El campo 'totalCRC' debe ser un número válido (colones CRC).");
  }
  const rounded = Math.round(value * 100) / 100;
  if (rounded <= 0) {
    throw new ValidationError("El campo 'totalCRC' debe ser mayor a 0.");
  }
  return rounded;
}

function parsePaymentMethod(value: unknown): PaymentMethod {
  if (typeof value !== "string" || !PAYMENT_METHODS.includes(value as PaymentMethod)) {
    throw new ValidationError(
      "El campo 'metodoPago' debe ser uno de: efectivo, sinpe, tarjeta, otro.",
    );
  }
  return value as PaymentMethod;
}

export function parseCreateSaleInput(input: unknown): CreateSaleInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo de la solicitud debe ser un objeto JSON.");

  const fecha = parseDateField(requireString(input, "fecha"), "fecha");
  const hora = parseHoraField(optionalNullableString(input, "hora"), "hora");
  const totalCRC = parseTotalCRC(input.totalCRC);
  const metodoPago = parsePaymentMethod(input.metodoPago);
  const nota = optionalString(input, "nota");

  const result: CreateSaleInput = { fecha, totalCRC, metodoPago };
  if (hora !== undefined) result.hora = hora; // null o string
  if (nota !== undefined) result.nota = nota;
  return result;
}

export function parseUpdateSaleInput(input: unknown): UpdateSaleInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo de la solicitud debe ser un objeto JSON.");

  // fecha forma parte de numeroFactura (consecutivo diario) y no se permite cambiar en update.
  if ("fecha" in input) {
    throw new ValidationError("El campo 'fecha' no se puede modificar en una venta existente (define el número de factura).");
  }
  // reason se usa solo en anulación/devolución (DELETE), no en actualización.
  if ("reason" in input) {
    throw new ValidationError("El campo 'reason' no se permite al actualizar una venta.");
  }

  const out: UpdateSaleInput = {};
  if ("hora" in input) {
    if (input.hora === null || input.hora === "") {
      out.hora = null;
    } else {
      out.hora = parseHoraField(optionalNullableString(input, "hora"), "hora") as string;
    }
  }
  if ("totalCRC" in input) {
    out.totalCRC = parseTotalCRC(input.totalCRC);
  }
  if ("metodoPago" in input) {
    out.metodoPago = parsePaymentMethod(input.metodoPago);
  }
  if ("nota" in input) {
    const nota = optionalNullableString(input, "nota");
    out.nota = nota === undefined ? undefined : nota; // null limpia, string asigna
  }

  if (Object.keys(out).length === 0) {
    throw new ValidationError("Debe incluir al menos un campo para actualizar.");
  }
  return out;
}

export function parseSaleListFilters(searchParams: URLSearchParams): SaleListFilters {
  const fechaDesde = searchParams.get("fechaDesde")?.trim() || undefined;
  const fechaHasta = searchParams.get("fechaHasta")?.trim() || undefined;
  const numeroFactura = searchParams.get("numeroFactura")?.trim() || undefined;

  if (fechaDesde) parseDateField(fechaDesde, "fechaDesde");
  if (fechaHasta) parseDateField(fechaHasta, "fechaHasta");
  if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
    throw new ValidationError("'fechaDesde' no puede ser mayor que 'fechaHasta'.");
  }
  if (numeroFactura && !NUMERO_FACTURA_RE.test(numeroFactura)) {
    throw new ValidationError(
      "El campo 'numeroFactura' debe tener formato {consecutivo}-{YYYYMMDD} (ej: 1-20260315).",
    );
  }

  const filters: SaleListFilters = {};
  if (fechaDesde) filters.fechaDesde = fechaDesde;
  if (fechaHasta) filters.fechaHasta = fechaHasta;
  if (numeroFactura) filters.numeroFactura = numeroFactura;
  return filters;
}
