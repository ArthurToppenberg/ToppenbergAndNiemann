// The universes: each is a whole project, with its truss (and later lighting and programming). The
// whole team shares them. Callers check who is allowed.
import { db } from "./client.ts";
import type { Prisma } from "./generated/client.ts";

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
  /** Each part's saved data, by part name. A part with nothing in it yet is missing. */
  parts: Record<string, unknown>;
};

/** Newest change first. Plain values, so the list can be handed to the browser. */
export async function listUniverses(): Promise<UniverseSummary[]> {
  const rows = await db().universe.findMany({ orderBy: { updatedAt: "desc" }, include: { updatedBy: { select: { username: true } } } });
  return rows.map((u) => ({ id: u.id, name: u.name, updatedAt: u.updatedAt.toISOString(), updatedBy: u.updatedBy?.username ?? null }));
}

export async function getUniverse(id: number): Promise<UniverseData | null> {
  const row = await db().universe.findUnique({ where: { id }, include: { parts: { select: { part: true, data: true } } } });
  return row && { id: row.id, name: row.name, parts: Object.fromEntries(row.parts.map((p) => [p.part, p.data])) };
}

/** `parts` is the data a new universe starts with, by part name, checked by the caller. A part it leaves out starts with nothing in it. */
export async function insertUniverse(name: string, userId: string, parts: Record<string, Prisma.InputJsonValue> = {}): Promise<number> {
  const { id } = await db().universe.create({
    data: {
      name,
      createdById: userId,
      updatedById: userId,
      parts: { create: Object.entries(parts).map(([part, data]) => ({ part, data, updatedById: userId })) },
    },
    select: { id: true },
  });
  return id;
}

/** False if there is no such universe (someone else deleted it). */
export async function renameUniverse(id: number, name: string, userId: string): Promise<boolean> {
  const { count } = await db().universe.updateMany({ where: { id }, data: { name, updatedById: userId } });
  return count > 0;
}

/** Its parts go with it. */
export async function deleteUniverse(id: number) {
  await db().universe.deleteMany({ where: { id } });
}

/** The caller has checked `data`. False if there is no such universe. The universe counts as changed too. */
export async function savePart(universeId: number, part: string, data: Prisma.InputJsonValue, userId: string): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const { count } = await tx.universe.updateMany({ where: { id: universeId }, data: { updatedById: userId } });
    if (!count) return false;
    await tx.universePart.upsert({
      where: { universeId_part: { universeId, part } },
      create: { universeId, part, data, updatedById: userId },
      update: { data, updatedById: userId },
    });
    return true;
  });
}
