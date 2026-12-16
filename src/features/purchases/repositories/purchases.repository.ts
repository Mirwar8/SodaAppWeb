import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { Purchase, PurchaseListFilters } from "@/features/purchases/types/purchase.types";

export type PurchaseDoc = Omit<Purchase, "id">;

let indexesReadyPromise: Promise<void> | null = null;

function toPurchase(doc: WithId<PurchaseDoc>): Purchase {
  return {
    id: doc._id.toHexString(),
    date: doc.date,
    supplierName: doc.supplierName,
    supplierInvoiceNumber: doc.supplierInvoiceNumber,
    items: doc.items ?? [],
    totalPaidCRC: doc.totalPaidCRC,
    paymentMethod: doc.paymentMethod,
    status: doc.status,
    note: doc.note,
    createdAt: doc.createdAt,
    createdBy: doc.createdBy,
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
}

async function ensureIndexes(col: Collection<PurchaseDoc>): Promise<void> {
  if (!indexesReadyPromise) {
    indexesReadyPromise = (async () => {
      await col.createIndex({ date: -1, createdAt: -1 });
      await col.createIndex({ status: 1 });
    })().catch((err) => {
      indexesReadyPromise = null;
      throw err;
    });
  }
  await indexesReadyPromise;
}

async function getCollection(): Promise<Collection<PurchaseDoc>> {
  const db = await getDb();
  const col = db.collection<PurchaseDoc>("purchases");
  await ensureIndexes(col);
  return col;
}

export const purchasesRepository = {
  async list(filters: PurchaseListFilters = {}): Promise<Purchase[]> {
    const col = await getCollection();
    const query: Record<string, unknown> = {};
    if (filters.fechaDesde || filters.fechaHasta) {
      const dateFilter: Record<string, string> = {};
      if (filters.fechaDesde) dateFilter.$gte = filters.fechaDesde;
      if (filters.fechaHasta) dateFilter.$lte = filters.fechaHasta;
      query.date = dateFilter;
    }
    if (filters.status) query.status = filters.status;

    const docs = await col.find(query).sort({ date: -1, createdAt: -1 }).toArray();
    return docs.map(toPurchase);
  },

  async getById(id: string): Promise<Purchase | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const doc = await col.findOne({ _id: new ObjectId(id) });
    return doc ? toPurchase(doc) : null;
  },

  async create(doc: PurchaseDoc): Promise<Purchase> {
    const col = await getCollection();
    const res = await col.insertOne(doc);
    const created = await col.findOne({ _id: res.insertedId });
    if (!created) throw new Error("No se pudo leer la compra creada.");
    return toPurchase(created);
  },

  async update(
    id: string,
    patch: Partial<PurchaseDoc>,
    unsetFields: Array<"note" | "supplierInvoiceNumber"> = [],
  ): Promise<Purchase | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const update: Record<string, unknown> = {};
    if (Object.keys(patch).length > 0) update.$set = patch;
    if (unsetFields.length > 0) {
      const unset: Record<string, ""> = {};
      for (const f of unsetFields) unset[f] = "";
      update.$unset = unset;
    }
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      update,
      { returnDocument: "after" },
    );
    return updated ? toPurchase(updated) : null;
  },
};
