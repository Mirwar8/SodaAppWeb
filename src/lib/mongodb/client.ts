import { MongoClient, type Db } from "mongodb";
import { getEnv } from "@/config/env";

type MongoCache = {
  client: MongoClient | null;
  promise: Promise<MongoClient> | null;
};

declare global {
  // eslint-disable-next-line no-var
  var __mongoCache: MongoCache | undefined;
}

const cache: MongoCache = globalThis.__mongoCache ?? { client: null, promise: null };
globalThis.__mongoCache = cache;

/**
 * Returns a reusable MongoClient. Does NOT connect on module import.
 * Connection happens on first call and is cached across hot reloads/dev.
 */
export async function getMongoClient(): Promise<MongoClient> {
  const { MONGODB_URI } = getEnv();

  if (cache.client) return cache.client;
  if (!cache.promise) {
    const client = new MongoClient(MONGODB_URI);
    cache.promise = client.connect().then((connected) => {
      cache.client = connected;
      return connected;
    }).catch((err) => {
      // Permite reintentar en el siguiente llamado si la conexión falla.
      cache.promise = null;
      cache.client = null;
      throw err;
    });
  }

  return cache.promise;
}

export async function getDb(): Promise<Db> {
  const { MONGODB_DB } = getEnv();
  const client = await getMongoClient();
  return client.db(MONGODB_DB);
}
