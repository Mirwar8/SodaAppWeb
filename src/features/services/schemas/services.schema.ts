import { ValidationError } from "@/features/sales/schemas/sales.schema";
import type {
  CreateServiceInput,
  ServiceStatus,
  UpdateServiceInput,
} from "@/features/services/types/services.types";

const STATUSES: readonly ServiceStatus[] = ["pendiente", "pagado"];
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

export function parseCreateServiceInput(input: unknown): CreateServiceInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser JSON válido.");

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) throw new ValidationError("El campo 'name' es obligatorio.");

  const provider = typeof input.provider === "string" ? input.provider.trim() : "";
  if (!provider) throw new ValidationError("El campo 'provider' es obligatorio.");

  const cutoffDate = typeof input.cutoffDate === "string" ? input.cutoffDate.trim() : "";
  if (!isValidDate(cutoffDate)) {
    throw new ValidationError("El campo 'cutoffDate' debe tener formato YYYY-MM-DD.");
  }

  let paymentDate: string | null = null;
  if (input.paymentDate !== undefined && input.paymentDate !== null && input.paymentDate !== "") {
    if (typeof input.paymentDate !== "string" || !isValidDate(input.paymentDate.trim())) {
      throw new ValidationError("El campo 'paymentDate' debe tener formato YYYY-MM-DD.");
    }
    paymentDate = input.paymentDate.trim();
  }

  const amountCRC = parseAmount(input.amountCRC);

  const status = input.status ?? "pendiente";
  if (typeof status !== "string" || !STATUSES.includes(status as ServiceStatus)) {
    throw new ValidationError("El campo 'status' debe ser: pendiente o pagado.");
  }

  const note =
    typeof input.note === "string" && input.note.trim() ? input.note.trim() : undefined;

  return {
    name,
    provider,
    cutoffDate,
    paymentDate,
    amountCRC,
    status: status as ServiceStatus,
    note,
  };
}

export function parseUpdateServiceInput(input: unknown): UpdateServiceInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser JSON válido.");
  const out: UpdateServiceInput = {};

  if ("name" in input) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name) throw new ValidationError("El campo 'name' no puede estar vacío.");
    out.name = name;
  }
  if ("provider" in input) {
    const provider = typeof input.provider === "string" ? input.provider.trim() : "";
    if (!provider) throw new ValidationError("El campo 'provider' no puede estar vacío.");
    out.provider = provider;
  }
  if ("cutoffDate" in input) {
    const cutoffDate = typeof input.cutoffDate === "string" ? input.cutoffDate.trim() : "";
    if (!isValidDate(cutoffDate)) throw new ValidationError("El campo 'cutoffDate' es inválido.");
    out.cutoffDate = cutoffDate;
  }
  if ("paymentDate" in input) {
    if (input.paymentDate === null || input.paymentDate === "") {
      out.paymentDate = null;
    } else if (typeof input.paymentDate === "string" && isValidDate(input.paymentDate.trim())) {
      out.paymentDate = input.paymentDate.trim();
    } else {
      throw new ValidationError("El campo 'paymentDate' es inválido.");
    }
  }
  if ("amountCRC" in input) out.amountCRC = parseAmount(input.amountCRC);
  if ("status" in input) {
    if (typeof input.status !== "string" || !STATUSES.includes(input.status as ServiceStatus)) {
      throw new ValidationError("El campo 'status' debe ser: pendiente o pagado.");
    }
    out.status = input.status as ServiceStatus;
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
