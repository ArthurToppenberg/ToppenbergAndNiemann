// Which DMX address each light of a universe starts at. Used by server and browser.

import { CHANNELS } from "./dmx.ts";

/** `address` is the light's first channel, 1 to 512. It takes as many channels as the light has in its profile (@app/fixtures), from there. */
export type PatchedLight = { id: string; address: number };

/** `id` is the id of a placed light (`LightsData`). */
export type PatchData = { fixtures: PatchedLight[] };

/** Far more than a universe has room for, and few enough that a save stays small. */
const MAX_PATCHED = CHANNELS;

const isPatched = (p: Partial<PatchedLight> | null): p is PatchedLight =>
  typeof p?.id === "string" && /^[a-z0-9]{1,16}$/.test(p.id) && Number.isInteger(p.address) && p.address! >= 1 && p.address! <= CHANNELS;

/** `value` as patch data, or null if it isn't. The result has only the fields above, always in the same order. */
export function parsePatchData(value: unknown): PatchData | null {
  const given = (value as Partial<PatchData> | null)?.fixtures;
  if (!Array.isArray(given) || given.length > MAX_PATCHED || !given.every(isPatched)) return null;
  if (new Set(given.map((p) => p.id)).size !== given.length) return null;
  return { fixtures: given.map(({ id, address }) => ({ id, address })) };
}
