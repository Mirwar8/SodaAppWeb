import { ValidationError } from "@/features/sales/schemas/sales.schema";
import type { PaymentMethod } from "@/features/sales/types/sales.types";
import type {
  CreateExpenseInput,
  ExpenseListFilters,
  ExpenseStatus,
  UpdateExpenseInput,
} from "@/features/expenses/types/expenses.types";

const PAYMENT_METHODS: readonly PaymentMethod[] = ["efectivo", "sinpe", "tarjeta", "otro"];
const STATUSES: readonly ExpenseStatus[] = ["pagado", "pendiente"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function parseAmount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ValidationError("El campo 'amountCRC' debe ser un número válido.");
  }
  const rounded = Math.round(value * 100) / 100;
  if (rounded <= 0) throw new ValidationError("El campo 'amountCRC' debe ser mayor a 0.");
  return rounded;
}

export function parseCreateExpenseInput(input: unknown): CreateExpenseInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser JSON válido.");

  const date = typeof input.date === "string" ? input.date.trim() : "";
  if (!isValidDate(date)) throw new ValidationError("El campo 'date' debe tener formato YYYY-MM-DD.");

  const category = typeof input.category === "string" ? input.category.trim() : "";
  if (!category) throw new ValidationError("El campo 'category' es obligatorio.");

  const description = typeof input.description === "string" ? input.description.trim() : "";
  if (!description) throw new ValidationError("El campo 'description' es obligatorio.");

  const amountCRC = parseAmount(input.amountCRC);

  if (
    typeof input.paymentMethod !== "string" ||
    !PAYMENT_METHODS.includes(input.paymentMethod as PaymentMethod)
  ) {
    throw new ValidationError("El campo 'paymentMethod' debe ser: efectivo, sinpe, tarjeta u otro.");
  }

  const status = input.status ?? "pagado";
  if (typeof status !== "string" || !STATUSES.includes(status as ExpenseStatus)) {
    throw new ValidationError("El campo 'status' debe ser: pagado o pendiente.");
  }

  const note =
    typeof input.note === "string" && input.note.trim() ? input.note.trim() : undefined;

  return {
    date,
    category,
    description,
    amountCRC,
    paymentMethod: input.paymentMethod as PaymentMethod,
    status: status as ExpenseStatus,
    note,
  };
}

export function parseUpdateExpenseInput(input: unknown): UpdateExpenseInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser JSON válido.");
  const out: UpdateExpenseInput = {};

  if ("date" in input) {
    const date = typeof input.date === "string" ? input.date.trim() : "";
    if (!isValidDate(date)) throw new ValidationError("El campo 'date' debe tener formato YYYY-MM-DD.");
    out.date = date;
  }
  if ("category" in input) {
    const category = typeof input.category === "string" ? input.category.trim() : "";
    if (!category) throw new ValidationError("El campo 'category' no puede estar vacío.");
    out.category = category;
  }
  if ("description" in input) {
    const description = typeof input.description === "string" ? input.description.trim() : "";
    if (!description) throw new ValidationError("El campo 'description' no puede estar vacío.");
    out.description = description;
  }
  if ("amountCRC" in input) out.amountCRC = parseAmount(input.amountCRC);
  if ("paymentMethod" in input) {
    if (
      typeof input.paymentMethod !== "string" ||
      !PAYMENT_METHODS.includes(input.paymentMethod as PaymentMethod)
    ) {
      throw new ValidationError("Método de pago inválido.");
    }
    out.paymentMethod = input.paymentMethod as PaymentMethod;
  }
  if ("status" in input) {
    if (typeof input.status !== "string" || !STATUSES.includes(input.status as ExpenseStatus)) {
      throw new ValidationError("Estado inválido.");
    }
    out.status = input.status as ExpenseStatus;
  }
  if ("note" in input) {
    out.note =
      input.note === null || input.note === ""
        ? null
        : typeof input.note === "string"
          ? input.note.trim()
          : undefined;
  }

  if (Object.keys(out).length === 0) {
    throw new ValidationError("Debe incluir al menos un campo para actualizar.");
  }
  return out;
}

export function parseExpenseListFilters(searchParams: URLSearchParams): ExpenseListFilters {
  const fechaDesde = searchParams.get("fechaDesde")?.trim() || undefined;
  const fechaHasta = searchParams.get("fechaHasta")?.trim() || undefined;
  const status = searchParams.get("status")?.trim() || undefined;
  if (fechaDesde && !isValidDate(fechaDesde)) throw new ValidationError("'fechaDesde' inválido.");
  if (fechaHasta && !isValidDate(fechaHasta)) throw new ValidationError("'fechaHasta' inválido.");
  if (status && !STATUSES.includes(status as ExpenseStatus)) throw new ValidationError("'status' inválido.");
  return { fechaDesde, fechaHasta, status: status as ExpenseStatus | undefined };
}
