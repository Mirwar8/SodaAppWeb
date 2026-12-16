import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { UtilityService, ServiceStatus } from "@/features/services/types/services.types";

export type ServiceDoc = Omit<UtilityService, "id">;

let indexesReadyPromise: Promise<void> | null = null;

function toService(doc: WithId<ServiceDoc>): UtilityService {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    provider: doc.provider,
    cutoffDate: doc.cutoffDate,
    paymentDate: doc.paymentDate ?? null,
    amountCRC: doc.amountCRC,
    status: doc.status,
    note: doc.note,
    createdAt: doc.createdAt,
    createdBy: doc.createdBy,
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
}

async function ensureIndexes(col: Collection<ServiceDoc>): Promise<void> {
  if (!indexesReadyPromise) {
    indexesReadyPromise = (async () => {
      await col.createIndex({ cutoffDate: 1, status: 1 });
    })().catch((err) => {
      indexesReadyPromise = null;
      throw err;
    });
  }
  await indexesReadyPromise;
}

async function getCollection(): Promise<Collection<ServiceDoc>> {
  const db = await getDb();
  const col = db.collection<ServiceDoc>("services");
  await ensureIndexes(col);
  return col;
}

export const servicesRepository = {
  async list(status?: ServiceStatus): Promise<UtilityService[]> {
    const col = await getCollection();
    const query = status ? { status } : {};
    const docs = await col.find(query).sort({ status: 1, cutoffDate: 1 }).toArray();
    return docs.map(toService);
  },

  async create(doc: ServiceDoc): Promise<UtilityService> {
    const col = await getCollection();
    const res = await col.insertOne(doc);
    const created = await col.findOne({ _id: res.insertedId });
    if (!created) throw new Error("No se pudo leer el servicio creado.");
    return toService(created);
  },

  async update(
    id: string,
    patch: Partial<ServiceDoc>,
    unsetNote = false,
  ): Promise<UtilityService | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const update: Record<string, unknown> = {};
    if (Object.keys(patch).length > 0) update.$set = patch;
    if (unsetNote) update.$unset = { note: "" };
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      update,
      { returnDocument: "after" },
    );
    return updated ? toService(updated) : null;
  },
};
