import { ValidationError } from "@/features/sales/schemas/sales.schema";
import type { PaymentMethod } from "@/features/sales/types/sales.types";
import type {
  CreatePurchaseInput,
  PurchaseItem,
  PurchaseListFilters,
  PurchaseStatus,
  UpdatePurchaseInput,
} from "@/features/purchases/types/purchase.types";

const PAYMENT_METHODS: readonly PaymentMethod[] = ["efectivo", "sinpe", "tarjeta", "otro"];
const PURCHASE_STATUSES: readonly PurchaseStatus[] = ["pagada", "pendiente"];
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

function parsePositiveAmount(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ValidationError(`El campo '${field}' debe ser un número válido.`);
  }
  const rounded = Math.round(value * 100) / 100;
  if (rounded <= 0) {
    throw new ValidationError(`El campo '${field}' debe ser mayor a 0.`);
  }
  return rounded;
}

function parseItems(raw: unknown): PurchaseItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ValidationError("Debe incluir al menos un producto en 'items'.");
  }
  return raw.map((entry, idx) => {
    if (!isRecord(entry)) {
      throw new ValidationError(`El item #${idx + 1} debe ser un objeto válido.`);
    }
    const productName = typeof entry.productName === "string" ? entry.productName.trim() : "";
    if (!productName) {
      throw new ValidationError(`El item #${idx + 1} requiere 'productName'.`);
    }
    const item: PurchaseItem = { productName };
    if (entry.quantity !== undefined && entry.quantity !== null && entry.quantity !== "") {
      if (typeof entry.quantity !== "number" || !Number.isFinite(entry.quantity) || entry.quantity <= 0) {
        throw new ValidationError(`La cantidad del item #${idx + 1} debe ser mayor a 0.`);
      }
      item.quantity = Math.round(entry.quantity * 100) / 100;
    }
    if (entry.unitPriceCRC !== undefined && entry.unitPriceCRC !== null && entry.unitPriceCRC !== "") {
      if (typeof entry.unitPriceCRC !== "number" || !Number.isFinite(entry.unitPriceCRC) || entry.unitPriceCRC < 0) {
        throw new ValidationError(`El precio unitario del item #${idx + 1} debe ser >= 0.`);
      }
      item.unitPriceCRC = Math.round(entry.unitPriceCRC * 100) / 100;
    }
    if (entry.lineTotalCRC !== undefined && entry.lineTotalCRC !== null && entry.lineTotalCRC !== "") {
      if (typeof entry.lineTotalCRC !== "number" || !Number.isFinite(entry.lineTotalCRC) || entry.lineTotalCRC < 0) {
        throw new ValidationError(`El subtotal del item #${idx + 1} debe ser >= 0.`);
      }
      item.lineTotalCRC = Math.round(entry.lineTotalCRC * 100) / 100;
    }
    return item;
  });
}

export function parseCreatePurchaseInput(input: unknown): CreatePurchaseInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser un objeto JSON válido.");

  const date = typeof input.date === "string" ? input.date.trim() : "";
  if (!isValidDate(date)) throw new ValidationError("El campo 'date' debe tener formato YYYY-MM-DD válido.");

  const supplierName = typeof input.supplierName === "string" ? input.supplierName.trim() : "";
  if (!supplierName) throw new ValidationError("El campo 'supplierName' es obligatorio.");

  const items = parseItems(input.items);
  const totalPaidCRC = parsePositiveAmount(input.totalPaidCRC, "totalPaidCRC");

  const paymentMethod = input.paymentMethod;
  if (typeof paymentMethod !== "string" || !PAYMENT_METHODS.includes(paymentMethod as PaymentMethod)) {
    throw new ValidationError("El campo 'paymentMethod' debe ser: efectivo, sinpe, tarjeta u otro.");
  }

  const status = input.status ?? "pagada";
  if (typeof status !== "string" || !PURCHASE_STATUSES.includes(status as PurchaseStatus)) {
    throw new ValidationError("El campo 'status' debe ser: pagada o pendiente.");
  }

  const supplierInvoiceNumber =
    typeof input.supplierInvoiceNumber === "string" && input.supplierInvoiceNumber.trim()
      ? input.supplierInvoiceNumber.trim()
      : undefined;
  const note =
    typeof input.note === "string" && input.note.trim() ? input.note.trim() : undefined;

  return {
    date,
    supplierName,
    supplierInvoiceNumber,
    items,
    totalPaidCRC,
    paymentMethod: paymentMethod as PaymentMethod,
    status: status as PurchaseStatus,
    note,
  };
}

export function parseUpdatePurchaseInput(input: unknown): UpdatePurchaseInput {
  if (!isRecord(input)) throw new ValidationError("El cuerpo debe ser un objeto JSON válido.");

  const out: UpdatePurchaseInput = {};
  if ("date" in input) {
    const date = typeof input.date === "string" ? input.date.trim() : "";
    if (!isValidDate(date)) throw new ValidationError("El campo 'date' debe tener formato YYYY-MM-DD válido.");
    out.date = date;
  }
  if ("supplierName" in input) {
    const supplierName = typeof input.supplierName === "string" ? input.supplierName.trim() : "";
    if (!supplierName) throw new ValidationError("El campo 'supplierName' no puede estar vacío.");
    out.supplierName = supplierName;
  }
  if ("supplierInvoiceNumber" in input) {
    out.supplierInvoiceNumber =
      input.supplierInvoiceNumber === null || input.supplierInvoiceNumber === ""
        ? null
        : typeof input.supplierInvoiceNumber === "string"
          ? input.supplierInvoiceNumber.trim()
          : undefined;
  }
  if ("items" in input) {
    out.items = parseItems(input.items);
  }
  if ("totalPaidCRC" in input) {
    out.totalPaidCRC = parsePositiveAmount(input.totalPaidCRC, "totalPaidCRC");
  }
  if ("paymentMethod" in input) {
    if (
      typeof input.paymentMethod !== "string" ||
      !PAYMENT_METHODS.includes(input.paymentMethod as PaymentMethod)
    ) {
      throw new ValidationError("El campo 'paymentMethod' debe ser: efectivo, sinpe, tarjeta u otro.");
    }
    out.paymentMethod = input.paymentMethod as PaymentMethod;
  }
  if ("status" in input) {
    if (typeof input.status !== "string" || !PURCHASE_STATUSES.includes(input.status as PurchaseStatus)) {
      throw new ValidationError("El campo 'status' debe ser: pagada o pendiente.");
    }
    out.status = input.status as PurchaseStatus;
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

export function parsePurchaseListFilters(searchParams: URLSearchParams): PurchaseListFilters {
  const fechaDesde = searchParams.get("fechaDesde")?.trim() || undefined;
  const fechaHasta = searchParams.get("fechaHasta")?.trim() || undefined;
  const status = searchParams.get("status")?.trim() || undefined;

  if (fechaDesde && !isValidDate(fechaDesde)) {
    throw new ValidationError("'fechaDesde' debe tener formato YYYY-MM-DD.");
  }
  if (fechaHasta && !isValidDate(fechaHasta)) {
    throw new ValidationError("'fechaHasta' debe tener formato YYYY-MM-DD.");
  }
  if (status && !PURCHASE_STATUSES.includes(status as PurchaseStatus)) {
    throw new ValidationError("'status' debe ser pagada o pendiente.");
  }

  return {
    fechaDesde,
    fechaHasta,
    status: status as PurchaseStatus | undefined,
  };
}
