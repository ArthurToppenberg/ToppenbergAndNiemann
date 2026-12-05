// Brings the database up to date: Better Auth's own tables, then tn app's. Nothing from Next in here.
import { getMigrations } from "better-auth/db/migration";
import type { PoolClient } from "pg";
import { createAccount } from "./accounts.ts";
import { getAuth } from "./auth.ts";
import { pool } from "./db.ts";

/** The account a new database starts with. */
export const ADMIN = { username: "admin", name: "Admin", defaultPassword: "admin" };

// Each step runs once per database. Only ever add a step at the end.
const steps: ((client: PoolClient) => Promise<unknown>)[] = [
  (client) =>
    client.query(`
      create table designs (
        id serial primary key,
        name text not null,
        code text not null,
        created_by text references "user" (id) on delete set null,
        updated_by text references "user" (id) on delete set null,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`),
  // The first account. Once only: removing it later does not bring it back.
  () => createAccount(ADMIN.username, ADMIN.name, ADMIN.defaultPassword),
];

async function setUp() {
  const client = await pool().connect();
  try {
    // One at a time, should two processes start together (the app and the account script).
    await client.query("select pg_advisory_lock(7310)");
    await (await getMigrations(getAuth().options)).runMigrations();
    await client.query("create table if not exists schema_steps (id integer primary key, applied_at timestamptz not null default now())");
    const done = new Set((await client.query("select id from schema_steps")).rows.map((row) => row.id));
    for (const [i, step] of steps.entries()) {
      if (done.has(i + 1)) continue;
      await client.query("begin");
      try {
        await step(client);
        await client.query("insert into schema_steps (id) values ($1)", [i + 1]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    // Closing the connection also releases the lock.
    client.release(true);
  }
}

const store = globalThis as unknown as { tnReady?: Promise<void> };

/** Resolves once the database is ready. Runs on first use, and again after a failure. */
export function ready(): Promise<void> {
  return (store.tnReady ??= setUp().catch((error) => {
    store.tnReady = undefined;
    throw error;
  }));
}
