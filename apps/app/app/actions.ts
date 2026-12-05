"use server";

// Every action is a public endpoint: each one checks who is calling and what they sent.
import { deleteDesign, insertDesign, listDesigns, updateDesign, type Design } from "../lib/designs.ts";
import { cleanName, isCode, isId } from "../lib/input.ts";
import { currentUser, type User } from "../lib/session.ts";

export type DesignResult =
  | { ok: true; designs: Design[]; id: number | null }
  | { ok: false; error: "login" | "invalid" | "missing" | "failed" };

async function change(work: (user: User) => Promise<DesignResult | number | null>): Promise<DesignResult> {
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "login" };
    const done = await work(user);
    if (done !== null && typeof done === "object") return done;
    return { ok: true, designs: await listDesigns(), id: done };
  } catch (error) {
    console.error("Changing a design failed", error);
    return { ok: false, error: "failed" };
  }
}

const invalid = { ok: false, error: "invalid" } as const;
const missing = { ok: false, error: "missing" } as const;

/** Saves over the design `id`, or as a new one named `name` when `id` is null. */
export async function saveDesign(id: number | null, name: string, code: string): Promise<DesignResult> {
  return change(async (user) => {
    if (!isCode(code)) return invalid;
    if (id === null) {
      const clean = cleanName(name);
      return clean ? insertDesign(clean, code, user.id) : invalid;
    }
    if (!isId(id)) return invalid;
    return (await updateDesign(id, { code }, user.id)) ? id : missing;
  });
}

export async function renameDesign(id: number, name: string): Promise<DesignResult> {
  return change(async (user) => {
    const clean = cleanName(name);
    if (!clean || !isId(id)) return invalid;
    return (await updateDesign(id, { name: clean }, user.id)) ? id : missing;
  });
}

export async function removeDesign(id: number): Promise<DesignResult> {
  return change(async () => {
    if (!isId(id)) return invalid;
    await deleteDesign(id);
    return null;
  });
}
