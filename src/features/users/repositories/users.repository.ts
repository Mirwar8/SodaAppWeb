import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { UserAccount } from "@/features/users/types/users.types";
import type { UserRole } from "@/lib/auth/types";

export type UserDoc = {
  username: string;
  name: string;
  email?: string;
  role: UserRole;
  passwordHash: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

let indexesReadyPromise: Promise<void> | null = null;

function toUserAccount(doc: WithId<UserDoc>): UserAccount {
  return {
    id: doc._id.toHexString(),
    username: doc.username,
    name: doc.name,
    email: doc.email,
    role: doc.role,
    active: doc.active,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function ensureIndexes(col: Collection<UserDoc>): Promise<void> {
  if (!indexesReadyPromise) {
    indexesReadyPromise = (async () => {
      await col.createIndex({ username: 1 }, { unique: true });
      await col.createIndex({ role: 1 });
    })().catch((err) => {
      indexesReadyPromise = null;
      throw err;
    });
  }
  await indexesReadyPromise;
}

async function getCollection(): Promise<Collection<UserDoc>> {
  const db = await getDb();
  const col = db.collection<UserDoc>("users");
  await ensureIndexes(col);
  return col;
}

export const usersRepository = {
  async count(): Promise<number> {
    const col = await getCollection();
    return col.countDocuments();
  },

  async list(): Promise<UserAccount[]> {
    const col = await getCollection();
    const docs = await col.find({}).sort({ role: 1, username: 1 }).toArray();
    return docs.map(toUserAccount);
  },

  async getById(id: string): Promise<UserAccount | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const doc = await col.findOne({ _id: new ObjectId(id) });
    return doc ? toUserAccount(doc) : null;
  },

  async findAuthByUsername(username: string): Promise<(UserAccount & { passwordHash: string }) | null> {
    const col = await getCollection();
    const doc = await col.findOne({ username: username.trim().toLowerCase() });
    if (!doc) return null;
    return {
      ...toUserAccount(doc),
      passwordHash: doc.passwordHash,
    };
  },

  async create(input: UserDoc): Promise<UserAccount> {
    const col = await getCollection();
    const res = await col.insertOne(input);
    const created = await col.findOne({ _id: res.insertedId });
    if (!created) throw new Error("No se pudo leer el usuario creado.");
    return toUserAccount(created);
  },

  async upsertSeedUser(input: UserDoc): Promise<{ created: boolean; user: UserAccount }> {
    const col = await getCollection();
    const existing = await col.findOne({ username: input.username });
    if (existing) {
      return { created: false, user: toUserAccount(existing) };
    }
    const res = await col.insertOne(input);
    const created = await col.findOne({ _id: res.insertedId });
    if (!created) throw new Error("No se pudo crear usuario seed.");
    return { created: true, user: toUserAccount(created) };
  },

  async update(
    id: string,
    patch: Partial<Omit<UserDoc, "username" | "createdAt">>,
    unsetEmail = false,
  ): Promise<UserAccount | null> {
    if (!ObjectId.isValid(id)) return null;
    const col = await getCollection();
    const update: Record<string, unknown> = {};
    if (Object.keys(patch).length > 0) update.$set = patch;
    if (unsetEmail) update.$unset = { email: "" };
    const updated = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      update,
      { returnDocument: "after" },
    );
    return updated ? toUserAccount(updated) : null;
  },
};
