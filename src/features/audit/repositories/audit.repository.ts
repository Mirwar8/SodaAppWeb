import { type Collection, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb/client";
import type { AuditLog } from "@/features/audit/types/audit.types";

type AuditLogDoc = Omit<AuditLog, "id">;

let indexesReadyPromise: Promise<void> | null = null;

function toAuditLog(doc: WithId<AuditLogDoc>): AuditLog {
  return {
    id: doc._id.toHexString(),
    resource: doc.resource,
    resourceId: doc.resourceId,
    action: doc.action,
    actorId: doc.actorId,
    actorName: doc.actorName,
    actorRole: doc.actorRole,
    summary: doc.summary,
    metadata: doc.metadata,
    createdAt: doc.createdAt,
  };
}

async function ensureIndexes(col: Collection<AuditLogDoc>): Promise<void> {
  if (!indexesReadyPromise) {
    indexesReadyPromise = (async () => {
      await col.createIndex({ createdAt: -1 });
      await col.createIndex({ resource: 1, resourceId: 1, createdAt: -1 });
    })().catch((err) => {
      indexesReadyPromise = null;
      throw err;
    });
  }
  await indexesReadyPromise;
}

async function getCollection(): Promise<Collection<AuditLogDoc>> {
  const db = await getDb();
  const col = db.collection<AuditLogDoc>("audit_logs");
  await ensureIndexes(col);
  return col;
}

export const auditRepository = {
  async record(entry: AuditLogDoc): Promise<void> {
    const col = await getCollection();
    await col.insertOne(entry);
  },

  async listRecent(limit = 50): Promise<AuditLog[]> {
    const col = await getCollection();
    const docs = await col.find({}).sort({ createdAt: -1 }).limit(limit).toArray();
    return docs.map(toAuditLog);
  },
};
