"use server";

// Every action is a public endpoint: each one checks who is calling and what they sent.
import { deleteUniverse, insertUniverse, listUniverses, renameUniverse as setUniverseName, type UniverseSummary } from "@app/db";
import { changeUsername, createStarterAccount, findAccount, USERNAME } from "../lib/accounts.ts";
import { cleanName, isId } from "../lib/input.ts";
import { NEW_UNIVERSE } from "../lib/parts.ts";
import { currentUser, type User } from "../lib/session.ts";

export type UniverseResult =
  | { ok: true; universes: UniverseSummary[]; id: number | null }
  | { ok: false; error: "login" | "invalid" | "missing" | "failed" };

async function change(work: (user: User) => Promise<UniverseResult | number | null>): Promise<UniverseResult> {
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "login" };
    const done = await work(user);
    if (done !== null && typeof done === "object") return done;
    return { ok: true, universes: await listUniverses(), id: done };
  } catch (error) {
    console.error("Changing a universe failed", error);
    return { ok: false, error: "failed" };
  }
}

const invalid = { ok: false, error: "invalid" } as const;
const missing = { ok: false, error: "missing" } as const;

export async function createUniverse(name: string): Promise<UniverseResult> {
  return change(async (user) => {
    const clean = cleanName(name);
    return clean ? insertUniverse(clean, user.id, NEW_UNIVERSE) : invalid;
  });
}

export async function renameUniverse(id: number, name: string): Promise<UniverseResult> {
  return change(async (user) => {
    const clean = cleanName(name);
    if (!clean || !isId(id)) return invalid;
    return (await setUniverseName(id, clean, user.id)) ? id : missing;
  });
}

export async function removeUniverse(id: number): Promise<UniverseResult> {
  return change(async () => {
    if (!isId(id)) return invalid;
    await deleteUniverse(id);
    return null;
  });
}

export type UsernameResult = { ok: true } | { ok: false; error: "login" | "invalid" | "same" | "taken" | "failed" };

/** Changes the caller's own username. It logs them out everywhere. */
export async function renameUser(wanted: string): Promise<UsernameResult> {
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "login" };
    const username = typeof wanted === "string" ? wanted.trim().toLowerCase() : "";
    if (!USERNAME.test(username)) return invalid;
    const owner = await findAccount(username);
    if (owner) return { ok: false, error: owner.id === user.id ? "same" : "taken" };
    await changeUsername(user.id, username);
    return { ok: true };
  } catch (error) {
    console.error("Changing a username failed", error);
    return { ok: false, error: "failed" };
  }
}

export type NewAccountResult = { ok: true; username: string; password: string } | { ok: false; error: "login" | "failed" };

/** Makes a new account. The caller gets its username and password, to hand on. */
export async function addAccount(): Promise<NewAccountResult> {
  try {
    const user = await currentUser();
    if (!user || user.mustChangePassword) return { ok: false, error: "login" };
    return { ok: true, ...(await createStarterAccount()) };
  } catch (error) {
    console.error("Making an account failed", error);
    return { ok: false, error: "failed" };
  }
}
