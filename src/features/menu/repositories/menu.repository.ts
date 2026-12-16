import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { MenuProduct } from "@/features/menu/types/menu.types";

export type MenuProductDoc = Omit<MenuProduct, "id">;

let indexesReadyPromise: Promise<void> | null = null;

function toMenuProduct(doc: WithId<MenuProductDoc>): MenuProduct {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    category: doc.category,
    priceCRC: doc.priceCRC ?? null,
    imageUrl: doc.imageUrl ?? null,
    description: doc.description,
    active: doc.active ?? true,
    sortOrder: doc.sortOrder ?? 100,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function ensureIndexes(col: Collection<MenuProductDoc>): Promise<void> {
  if (!indexesReadyPromise) {
    indexesReadyPromise = (async () => {
      await col.createIndex({ name: 1 }, { unique: true });
      await col.createIndex({ category: 1, sortOrder: 1 });
    })().catch((err) => {
      indexesReadyPromise = null;
      throw err;
    });
  }
  await indexesReadyPromise;
}

async function getCollection(): Promise<Collection<MenuProductDoc>> {
  const db = await getDb();
  const col = db.collection<MenuProductDoc>("products");
  await ensureIndexes(col);
  return col;
}

export const menuRepository = {
  async count(): Promise<number> {
    const col = await getCollection();
    return col.countDocuments();
  },

  async list(onlyActive = false): Promise<MenuProduct[]> {
    const col = await getCollection();
    const query = onlyActive ? { active: true } : {};
    const docs = await col.find(query).sort({ sortOrder: 1, name: 1 }).toArray();
    return docs.map(toMenuProduct);
  },

  async create(doc: MenuProductDoc): Promise<MenuProduct> {
    const col = await getCollection();
    const res = await col.insertOne(doc);
    const created = await col.findOne({ _id: res.insertedId });
    if (!created) throw new Error("No se pudo leer el producto creado.");
    return toMenuProduct(created);
  },

  async upsertSeedProduct(doc: MenuProductDoc): Promise<{ created: boolean }> {
    const col = await getCollection();
    const existing = await col.findOne({ name: doc.name });
    if (existing) return { created: false };
    await col.insertOne(doc);
    return { created: true };
  },

  async update(
    id: string,
    patch: Partial<MenuProductDoc>,
    unsetDescription = false,
  ): Promise<MenuProduct | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const update: Record<string, unknown> = {};
    if (Object.keys(patch).length > 0) update.$set = patch;
    if (unsetDescription) update.$unset = { description: "" };
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      update,
      { returnDocument: "after" },
    );
    return updated ? toMenuProduct(updated) : null;
  },

  async remove(id: string): Promise<boolean> {
    if (!ObjectId.isValid(id)) return false;
    const col = await getCollection();
    const res = await col.deleteOne({ _id: new ObjectId(id) });
    return res.deletedCount === 1;
  },
};
