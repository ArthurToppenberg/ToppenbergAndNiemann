// The saved truss designs. The whole team shares them. Callers check who is allowed.
import { db } from "./client.ts";

export type Design = {
  id: number;
  name: string;
  /** The truss editor's design code. */
  code: string;
  updatedAt: string;
  updatedBy: string | null;
};

/** Newest change first. Plain values, so the list can be handed to the browser. */
export async function listDesigns(): Promise<Design[]> {
  const rows = await db().design.findMany({ orderBy: { updatedAt: "desc" }, include: { updatedBy: { select: { name: true } } } });
  return rows.map((d) => ({ id: d.id, name: d.name, code: d.code, updatedAt: d.updatedAt.toISOString(), updatedBy: d.updatedBy?.name ?? null }));
}

export async function insertDesign(name: string, code: string, userId: string): Promise<number> {
  const { id } = await db().design.create({ data: { name, code, createdById: userId, updatedById: userId }, select: { id: true } });
  return id;
}

/** False if there is no such design (someone else deleted it). */
export async function updateDesign(id: number, change: { name: string } | { code: string }, userId: string): Promise<boolean> {
  const { count } = await db().design.updateMany({ where: { id }, data: { ...change, updatedById: userId } });
  return count > 0;
}

export async function deleteDesign(id: number) {
  await db().design.deleteMany({ where: { id } });
}
