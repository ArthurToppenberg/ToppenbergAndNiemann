// The universes: each is a whole project, with its truss (and later lighting and programming). The
// whole team shares them. Callers check who is allowed.
import { db } from "./client.ts";

export type UniverseSummary = {
  id: number;
  name: string;
  updatedAt: string;
  updatedBy: string | null;
};

/** Everything in a universe, fetched in one go when it is opened. */
export type UniverseData = {
  id: number;
  name: string;
  /** The truss editor's design code, "" when nothing is built. */
  truss: string;
};

/** Newest change first. Plain values, so the list can be handed to the browser. */
export async function listUniverses(): Promise<UniverseSummary[]> {
  const rows = await db().universe.findMany({ orderBy: { updatedAt: "desc" }, include: { updatedBy: { select: { username: true } } } });
  return rows.map((u) => ({ id: u.id, name: u.name, updatedAt: u.updatedAt.toISOString(), updatedBy: u.updatedBy?.username ?? null }));
}

export async function getUniverse(id: number): Promise<UniverseData | null> {
  const row = await db().universe.findUnique({ where: { id }, include: { truss: { select: { code: true } } } });
  return row && { id: row.id, name: row.name, truss: row.truss?.code ?? "" };
}

export async function insertUniverse(name: string, userId: string): Promise<number> {
  const { id } = await db().universe.create({ data: { name, createdById: userId, updatedById: userId }, select: { id: true } });
  return id;
}

/** False if there is no such universe (someone else deleted it). */
export async function renameUniverse(id: number, name: string, userId: string): Promise<boolean> {
  const { count } = await db().universe.updateMany({ where: { id }, data: { name, updatedById: userId } });
  return count > 0;
}

/** Its truss goes with it. */
export async function deleteUniverse(id: number) {
  await db().universe.deleteMany({ where: { id } });
}

/** False if there is no such universe. The universe counts as changed too. */
export async function saveTruss(universeId: number, code: string, userId: string): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const { count } = await tx.universe.updateMany({ where: { id: universeId }, data: { updatedById: userId } });
    if (!count) return false;
    await tx.truss.upsert({ where: { universeId }, create: { universeId, code, updatedById: userId }, update: { code, updatedById: userId } });
    return true;
  });
}
