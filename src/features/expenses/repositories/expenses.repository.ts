import { ObjectId, type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { Expense, ExpenseListFilters } from "@/features/expenses/types/expenses.types";

export type ExpenseDoc = Omit<Expense, "id">;

let indexesReadyPromise: Promise<void> | null = null;

function toExpense(doc: WithId<ExpenseDoc>): Expense {
  return {
    id: doc._id.toHexString(),
    date: doc.date,
    category: doc.category,
    description: doc.description,
    amountCRC: doc.amountCRC,
    paymentMethod: doc.paymentMethod,
    status: doc.status,
    note: doc.note,
    createdAt: doc.createdAt,
    createdBy: doc.createdBy,
    updatedAt: doc.updatedAt,
    updatedBy: doc.updatedBy,
  };
}

async function ensureIndexes(col: Collection<ExpenseDoc>): Promise<void> {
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

async function getCollection(): Promise<Collection<ExpenseDoc>> {
  const db = await getDb();
  const col = db.collection<ExpenseDoc>("expenses");
  await ensureIndexes(col);
  return col;
}

export const expensesRepository = {
  async list(filters: ExpenseListFilters = {}): Promise<Expense[]> {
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
    return docs.map(toExpense);
  },

  async create(doc: ExpenseDoc): Promise<Expense> {
    const col = await getCollection();
    const res = await col.insertOne(doc);
    const created = await col.findOne({ _id: res.insertedId });
    if (!created) throw new Error("No se pudo leer el gasto creado.");
    return toExpense(created);
  },

  async update(
    id: string,
    patch: Partial<ExpenseDoc>,
    unsetNote = false,
  ): Promise<Expense | null> {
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
    return updated ? toExpense(updated) : null;
  },
};
