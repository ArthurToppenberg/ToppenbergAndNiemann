// The effects of a universe: what a light show does along a path. Used by server and browser.
import { MAX_NAME, nameFree } from "./paths.ts";
import { isVolume, type VolumeId } from "./volumes.ts";

/** What an effect does when it has gone the whole path. */
export const MODES = ["once", "repeat", "pingpong"] as const;
export type Mode = (typeof MODES)[number];

/** An effect: what it is called, the path it follows (null for none yet), the premade volume it works within (left out for none), the time in seconds the volume takes along the whole path and what it does at the end of the path: stop (once), start again (repeat) or turn and go back, again and again (pingpong), the colour (#rrggbb) an emitter shows when the volume hits it and the time in seconds it then takes to fade off after it has been shown for a moment, and whether the path is cut down to the part between the first and the last emitter the volume meets (trim). */
export type Effect = { id: number; name: string; pathId: number | null; volume?: VolumeId; time: number; mode: Mode; color: string; fade: number; trim: boolean };

/** `next` is the id the next effect gets: ids are never used again, not even after an effect is deleted. */
export type EffectsData = { next: number; effects: Effect[] };

/** The longest an effect may take, in seconds: more than any show needs, and a sane end to what can be typed. */
export const MAX_TIME = 3600;

/** Far more than anyone makes, and few enough that a save stays small. */
const MAX_EFFECTS = 200;

const isEffect = (e: Partial<Effect> | null): e is Effect =>
  Number.isInteger(e?.id) &&
  e!.id! >= 0 &&
  typeof e?.name === "string" &&
  e.name.trim().length > 0 &&
  e.name.length <= MAX_NAME &&
  (e.pathId === null || (Number.isInteger(e.pathId) && e.pathId! >= 0)) &&
  (e.volume === undefined || isVolume(e.volume)) &&
  Number.isFinite(e.time) &&
  e.time! > 0 &&
  e.time! <= MAX_TIME &&
  MODES.includes(e.mode as Mode) &&
  typeof e.color === "string" &&
  /^#[0-9a-f]{6}$/.test(e.color) &&
  Number.isFinite(e.fade) &&
  e.fade! > 0 &&
  e.fade! <= MAX_TIME &&
  typeof e.trim === "boolean";

/** `value` as effects data, or null if it isn't. The result has only the fields above, always in the same order. */
export function parseEffectsData(value: unknown): EffectsData | null {
  const { next, effects } = (value ?? {}) as Partial<EffectsData>;
  if (!Number.isInteger(next) || next! < 0 || !Array.isArray(effects) || effects.length > MAX_EFFECTS || !effects.every(isEffect)) return null;
  if (new Set(effects.map((e) => e.id)).size !== effects.length || effects.some((e) => e.id >= next!)) return null;
  // No two effects are called the same.
  if (effects.some((e, i) => !nameFree(effects.slice(0, i), e.name))) return null;
  return { next: next!, effects: effects.map(({ id, name, pathId, volume, time, mode, color, fade, trim }) => ({ id, name, pathId, ...(volume === undefined ? {} : { volume }), time, mode, color, fade, trim })) };
}
