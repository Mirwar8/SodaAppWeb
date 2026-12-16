import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { Sale, SaleItem, SaleListFilters, SaleStatus } from "@/features/sales/types/sales.types";

export type SaleDoc = {
  fecha: string; // YYYY-MM-DD
  hora: string | null;
  horaReportada: boolean;
  numeroFactura: string; // {seq}-{YYYYMMDD}
  totalCRC: number;
  metodoPago: Sale["metodoPago"];
  estado: SaleStatus;
  vendedorId: string;
  vendedorNombre?: string;
  clienteSimbolico?: string | null;
  items?: SaleItem[];
  nota?: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  voidedAt?: string;
  voidedBy?: string;
  voidReason?: string;
};

let indexesReadyPromise: Promise<void> | null = null;

function normalizeClienteSimbolico(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function normalizeSaleItems(items: SaleItem[] | undefined): SaleItem[] | undefined {
  if (items === undefined) return undefined;
  if (items.length === 0) return [];

  const normalized: SaleItem[] = [];
  for (const item of items) {
    const productName = item.productName?.trim();
    if (!productName) continue;
    const normalizedItem: SaleItem = { productName };
    if (typeof item.quantity === "number" && Number.isFinite(item.quantity) && item.quantity > 0) {
      normalizedItem.quantity = item.quantity;
    }
    if (item.unitPriceCRC === null) {
      normalizedItem.unitPriceCRC = null;
    } else if (typeof item.unitPriceCRC === "number" && Number.isFinite(item.unitPriceCRC) && item.unitPriceCRC >= 0) {
      normalizedItem.unitPriceCRC = Math.round(item.unitPriceCRC * 100) / 100;
    }
    if (item.lineTotalCRC === null) {
      normalizedItem.lineTotalCRC = null;
    } else if (typeof item.lineTotalCRC === "number" && Number.isFinite(item.lineTotalCRC) && item.lineTotalCRC >= 0) {
      normalizedItem.lineTotalCRC = Math.round(item.lineTotalCRC * 100) / 100;
    }
    normalized.push(normalizedItem);
  }
  return normalized;
}

function toSale(doc: WithId<SaleDoc>): Sale {
  const clienteSimbolico = normalizeClienteSimbolico(doc.clienteSimbolico);
  const items = Array.isArray(doc.items) ? normalizeSaleItems(doc.items) : undefined;

  return {
    id: doc._id.toHexString(),
    fecha: doc.fecha,
    hora: doc.hora ?? null,
    horaReportada: doc.horaReportada ?? false,
    numeroFactura: doc.numeroFactura,
    totalCRC: doc.totalCRC,
    metodoPago: doc.metodoPago,
    estado: doc.estado,
    vendedorId: doc.vendedorId,
    vendedorNombre: doc.vendedorNombre,
    ...(clienteSimbolico !== undefined && clienteSimbolico !== null ? { clienteSimbolico } : {}),
    ...(items !== undefined ? { items } : {}),
    nota: doc.nota,
    createdAt: doc.createdAt,
    createdBy: doc.createdBy,
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
    voidedAt: doc.voidedAt,
    voidedBy: doc.voidedBy,
    voidReason: doc.voidReason,
  };
}

async function ensureIndexes(col: Collection<SaleDoc>): Promise<void> {
  if (!indexesReadyPromise) {
    indexesReadyPromise = (async () => {
      // Índice único por fecha+numeroFactura (D2). Idempotente.
      await col.createIndex({ fecha: 1, numeroFactura: 1 }, { unique: true });
      await col.createIndex({ fecha: -1, createdAt: -1 });
    })().catch((err) => {
      // Permite reintentar si falla la creación de índices.
      indexesReadyPromise = null;
      throw err;
    });
  }
  await indexesReadyPromise;
}

async function getCollection(): Promise<Collection<SaleDoc>> {
  const db = await getDb();
  const col = db.collection<SaleDoc>("sales");
  await ensureIndexes(col);
  return col;
}

function normalizeSuggestionQuery(q?: string): string | undefined {
  const trimmed = q?.trim();
  return trimmed ? trimmed.toLocaleLowerCase("es") : undefined;
}

function formatDateForInvoice(fecha: string): string {
  // fecha: YYYY-MM-DD -> YYYYMMDD
  return fecha.replaceAll("-", "");
}

export function buildNumeroFactura(seq: number, fecha: string): string {
  return `${seq}-${formatDateForInvoice(fecha)}`;
}

function parseSeqFromNumeroFactura(numeroFactura: string, yyyymmdd: string): number | null {
  const m = numeroFactura.match(/^(\d+)-(\d{8})$/);
  if (!m) return null;
  if (m[2] !== yyyymmdd) return null;
  const seq = Number(m[1]);
  return Number.isInteger(seq) && seq > 0 ? seq : null;
}

async function getMaxSeqForFecha(col: Collection<SaleDoc>, fecha: string): Promise<number> {
  const yyyymmdd = formatDateForInvoice(fecha);
  const regex = new RegExp(`^\\d+-${yyyymmdd}$`);
  // Leemos solo numeroFactura de las ventas del día y calculamos MAX en app.
  // Evita depender de agregaciones con $toInt y es suficiente para el volumen de una soda.
  const docs = await col
    .find({ fecha, numeroFactura: { $regex: regex } }, { projection: { numeroFactura: 1, _id: 0 } })
    .toArray();

  let max = 0;
  for (const doc of docs) {
    const seq = parseSeqFromNumeroFactura(doc.numeroFactura, yyyymmdd);
    if (seq !== null && seq > max) max = seq;
  }
  return max;
}

export async function getNextNumeroFactura(fecha: string): Promise<string> {
  const col = await getCollection();
  const maxSeq = await getMaxSeqForFecha(col, fecha);
  return buildNumeroFactura(maxSeq + 1, fecha);
}

export type CreateSaleDocInput = Omit<SaleDoc, "numeroFactura"> & { numeroFactura?: string };

export const salesRepository = {
  async list(filters: SaleListFilters = {}): Promise<Sale[]> {
    const col = await getCollection();
    const query: Record<string, unknown> = {};

    if (filters.fechaDesde || filters.fechaHasta) {
      const fecha: Record<string, string> = {};
      if (filters.fechaDesde) fecha.$gte = filters.fechaDesde;
      if (filters.fechaHasta) fecha.$lte = filters.fechaHasta;
      query.fecha = fecha;
    }
    if (filters.numeroFactura) {
      query.numeroFactura = filters.numeroFactura;
    }

    const docs = await col.find(query).sort({ fecha: -1, createdAt: -1 }).toArray();
    return docs.map(toSale);
  },

  async listCustomerSuggestions(q?: string, limit = 10): Promise<string[]> {
    const col = await getCollection();
    const normalizedQuery = normalizeSuggestionQuery(q);
    const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 25) : 10;

    const docs = await col
      .find(
        { clienteSimbolico: { $type: "string", $nin: ["", null] } },
        { projection: { clienteSimbolico: 1, _id: 0 } },
      )
      .toArray();

    const seen = new Set<string>();
    const suggestions: string[] = [];

    for (const doc of docs) {
      const raw = typeof doc.clienteSimbolico === "string" ? doc.clienteSimbolico : "";
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const key = trimmed.toLocaleLowerCase("es");
      if (normalizedQuery && !key.includes(normalizedQuery)) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      suggestions.push(trimmed);
    }

    suggestions.sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
    return suggestions.slice(0, safeLimit);
  },

  async getById(id: string): Promise<Sale | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const doc = await col.findOne({ _id: new ObjectId(id) });
    return doc ? toSale(doc) : null;
  },

  async create(input: CreateSaleDocInput): Promise<Sale> {
    const col = await getCollection();

    // Genera número consultando el MAX real por fecha en cada intento.
    // Más robusto ante concurrencia que count+1 local: si hay colisión por carrera,
    // el siguiente intento vuelve a leer el MAX actual e intenta el siguiente consecutivo.
    const maxAttempts = 8;
    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const maxSeq = await getMaxSeqForFecha(col, input.fecha);
      // attempt actúa como offset defensivo adicional ante carreras repetidas.
      const numeroFactura = input.numeroFactura ?? buildNumeroFactura(maxSeq + 1 + attempt, input.fecha);

      const clienteSimbolico = normalizeClienteSimbolico(input.clienteSimbolico);
      const items = normalizeSaleItems(input.items);

      const doc: SaleDoc = {
        ...input,
        numeroFactura,
        ...(clienteSimbolico ? { clienteSimbolico } : {}),
        ...(items !== undefined && items.length > 0 ? { items } : {}),
      };

      // Si vienen expl?citamente como null/undefined/vac?os, evita persistir claves con null/[].
      if (clienteSimbolico === undefined || clienteSimbolico === null) delete (doc as Partial<SaleDoc>).clienteSimbolico;
      if (items === undefined || items.length === 0) delete (doc as Partial<SaleDoc>).items;

      try {
        const res = await col.insertOne(doc);
        const created = await col.findOne({ _id: res.insertedId });
        if (!created) throw new Error("No se pudo leer la venta creada.");
        return toSale(created);
      } catch (err: unknown) {
        lastError = err;
        if (isDuplicateKeyError(err)) {
          // carrera: reconsultar MAX en el siguiente intento
          continue;
        }
        throw err;
      }
    }

    throw lastError instanceof Error ? lastError : new Error("No se pudo crear la venta por conflicto de consecutivo.");
  },

  async update(
    id: string,
    patch: Partial<SaleDoc>,
    unsetFields: Array<keyof SaleDoc> = [],
    expectedEstado?: SaleStatus,
  ): Promise<Sale | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const _id = new ObjectId(id);

    // No permitir sobreescribir campos inmutables/críticos.
    const {
      numeroFactura: _nf,
      createdAt: _ca,
      createdBy: _cb,
      fecha: _fecha,
      _id: _ignored,
      ...safePatch
    } = patch as Partial<SaleDoc> & {
      _id?: unknown;
      numeroFactura?: string;
      createdAt?: string;
      createdBy?: string;
      fecha?: string;
    };

    if ("clienteSimbolico" in safePatch) {
      const normalized = normalizeClienteSimbolico(safePatch.clienteSimbolico);
      if (normalized === undefined || normalized === null) {
        // null/undefined = omisi?n: no hacer $set null (usar unsetFields para limpiar).
        delete (safePatch as Partial<SaleDoc>).clienteSimbolico;
      } else {
        (safePatch as Partial<SaleDoc>).clienteSimbolico = normalized;
      }
    }
    if ("items" in safePatch) {
      const normalized = normalizeSaleItems(safePatch.items);
      if (normalized === undefined || normalized.length === 0) {
        // undefined/[] = omisi?n: no hacer $set [] (usar unsetFields para limpiar).
        delete (safePatch as Partial<SaleDoc>).items;
      } else {
        (safePatch as Partial<SaleDoc>).items = normalized;
      }
    }

    const update: Record<string, unknown> = {};
    if (Object.keys(safePatch).length > 0) {
      update.$set = safePatch;
    }
    if (unsetFields.length > 0) {
      const unset: Record<string, ""> = {};
      for (const field of unsetFields) {
        // Solo campos opcionales limpiables.
        if (
          field === "nota" ||
          field === "voidReason" ||
          field === "voidedAt" ||
          field === "voidedBy" ||
          field === "vendedorNombre" ||
          field === "clienteSimbolico" ||
          field === "items"
        ) {
          unset[String(field)] = "";
        }
      }
      if (Object.keys(unset).length > 0) {
        update.$unset = unset;
      }
    }

    const filter: Record<string, unknown> = { _id };
    if (expectedEstado) filter.estado = expectedEstado;

    if (Object.keys(update).length === 0) {
      const existing = await col.findOne(filter);
      return existing ? toSale(existing) : null;
    }

    const res = await col.findOneAndUpdate(filter, update, { returnDocument: "after" });
    return res ? toSale(res) : null;
  },

  async setStatus(
    id: string,
    estado: SaleStatus,
    audit: { updatedAt: string; updatedBy: string; voidedAt?: string; voidedBy?: string; voidReason?: string },
    expectedEstado?: SaleStatus,
  ): Promise<Sale | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const _id = new ObjectId(id);
    const filter: Record<string, unknown> = { _id };
    if (expectedEstado) filter.estado = expectedEstado;
    const res = await col.findOneAndUpdate(
      filter,
      { $set: { estado, ...audit } },
      { returnDocument: "after" },
    );
    return res ? toSale(res) : null;
  },
};

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;
}
