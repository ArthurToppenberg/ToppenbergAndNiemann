import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client.ts";

// Kept on globalThis so the dev server's reloads don't open a new pool each time.
const store = globalThis as unknown as { tnPrisma?: PrismaClient };

/** The Prisma client, made on first use: building an app must not need a database. */
export function db(): PrismaClient {
  if (!store.tnPrisma) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    store.tnPrisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 5000 }) });
  }
  return store.tnPrisma;
}

export async function closeDb() {
  await store.tnPrisma?.$disconnect();
  store.tnPrisma = undefined;
}
