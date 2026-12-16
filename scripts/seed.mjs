import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { MongoClient } from "mongodb";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

const BASE_MENU = [
  { name: "Tortillas aliñadas con queso", category: "Desayunos y Comidas", sortOrder: 1 },
  { name: "Empanadas de queso", category: "Desayunos y Comidas", sortOrder: 2 },
  { name: "Empanadas de carne", category: "Desayunos y Comidas", sortOrder: 3 },
  { name: "Empanadas de frijoles con queso", category: "Desayunos y Comidas", sortOrder: 4 },
  { name: "Empanadas de picadillo", category: "Desayunos y Comidas", sortOrder: 5 },
  { name: "Empanadas de chicharrón", category: "Desayunos y Comidas", sortOrder: 6 },
  { name: "Gallo de pescado", category: "Desayunos y Comidas", sortOrder: 7 },
  { name: "Gallo de salchichón", category: "Desayunos y Comidas", sortOrder: 8 },
  { name: "Ceviche costeño", category: "Desayunos y Comidas", sortOrder: 9 },
  { name: "Ceviche mixto", category: "Desayunos y Comidas", sortOrder: 10 },
  { name: "Ceviche tradicional", category: "Desayunos y Comidas", sortOrder: 11 },
  { name: "Hamburguesas", category: "Desayunos y Comidas", sortOrder: 12 },
  { name: "Sandwich de carne", category: "Desayunos y Comidas", sortOrder: 13 },
  { name: "Sandwich de jamón y queso", category: "Desayunos y Comidas", sortOrder: 14 },
  { name: "Café negro", category: "Bebidas Calientes", sortOrder: 15 },
  { name: "Café con leche", category: "Bebidas Calientes", sortOrder: 16 },
  { name: "Aguadulce", category: "Bebidas Calientes", sortOrder: 17 },
  { name: "Té", category: "Bebidas Calientes", sortOrder: 18 },
  { name: "Chocolate", category: "Bebidas Calientes", sortOrder: 19 },
  { name: "Gaseosas", category: "Bebidas Frías", sortOrder: 20 },
  { name: "Batidos en agua (mora, papaya, crema, piña)", category: "Bebidas Frías", sortOrder: 21 },
  { name: "Batidos en leche (mora, papaya, crema, piña)", category: "Bebidas Frías", sortOrder: 22 },
];

async function main() {
  loadEnvLocal();
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || "soda_management";

  if (!uri) {
    console.error("[seed] Falta MONGODB_URI en .env.local o variables de entorno.");
    process.exit(1);
  }

  const client = new MongoClient(uri);
  await client.connect();
  try {
    const db = client.db(dbName);
    const now = new Date().toISOString();
    const defaultPass = process.env.SEED_INITIAL_PASSWORD || "Godlove77";

    const usersCol = db.collection("users");
    await usersCol.createIndex({ username: 1 }, { unique: true });

    const initialUsers = [
      { username: "admin", name: "Administrador", role: "admin", pass: process.env.AUTH_ADMIN_PASS || defaultPass },
      { username: "vendedor", name: "Vendedor", role: "vendedor", pass: process.env.AUTH_SELLER_PASS || defaultPass },
      { username: "economista", name: "Economista", role: "economista", pass: process.env.AUTH_ECONOMIST_PASS || defaultPass },
    ];

    let usersCreated = 0;
    for (const u of initialUsers) {
      const existing = await usersCol.findOne({ username: u.username });
      if (!existing) {
        await usersCol.insertOne({
          username: u.username,
          name: u.name,
          role: u.role,
          passwordHash: hashPassword(u.pass),
          active: true,
          createdAt: now,
          updatedAt: now,
        });
        usersCreated++;
      }
    }

    const productsCol = db.collection("products");
    await productsCol.createIndex({ name: 1 }, { unique: true });
    let productsCreated = 0;
    for (const item of BASE_MENU) {
      const existing = await productsCol.findOne({ name: item.name });
      if (!existing) {
        await productsCol.insertOne({
          name: item.name,
          category: item.category,
          priceCRC: null,
          imageUrl: null,
          active: true,
          sortOrder: item.sortOrder,
          createdAt: now,
          updatedAt: now,
        });
        productsCreated++;
      }
    }

    console.log(`[seed] Completado en DB "${dbName}": ${usersCreated} usuarios nuevos, ${productsCreated} productos nuevos.`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("[seed] Error:", err);
  process.exit(1);
});
