// The database connection. Also used by scripts/user.ts, so nothing from Next in here.
import pg from "pg";

// Kept on globalThis so the dev server's reloads don't open a new pool each time.
const store = globalThis as unknown as { tnPool?: pg.Pool };

export function pool(): pg.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return (store.tnPool ??= new pg.Pool({ connectionString: url, connectionTimeoutMillis: 5000 }));
}

export async function closePool() {
  await store.tnPool?.end();
  store.tnPool = undefined;
}
