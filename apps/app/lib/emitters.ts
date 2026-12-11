// The emitters of a universe: how a light reacts when a volume hits it. Used by server and browser.
import type { Curve } from "@app/editor/curve";
import { MAX_TIME } from "./effects.ts";
import { MAX_NAME, nameFree } from "./paths.ts";

/** An emitter: what it is called, how long its curve lasts in seconds, the colour (#rrggbb) a light shows and its curve, the intensity over that duration. */
export type Emitter = { id: number; name: string; duration: number; color: string; curve: Curve };

/** `next` is the id the next emitter gets: ids are never used again, not even after an emitter is deleted. */
export type EmittersData = { next: number; emitters: Emitter[] };

/** Far more than anyone makes, and few enough that a save stays small. */
const MAX_EMITTERS = 200;

const isLevel = (n: unknown): n is number => typeof n === "number" && n >= 0 && n <= 1;

const isCurve = (c: unknown): c is Curve =>
  Array.isArray(c) &&
  c.length === 3 &&
  c.every((p) => isLevel(p?.x) && isLevel(p?.y)) &&
  // The curve starts at the start of the duration and ends at its end.
  c[0].x === 0 &&
  c[2].x === 1;

const isEmitter = (e: Partial<Emitter> | null): e is Emitter =>
  Number.isInteger(e?.id) &&
  e!.id! >= 0 &&
  typeof e?.name === "string" &&
  e.name.trim().length > 0 &&
  e.name.length <= MAX_NAME &&
  Number.isFinite(e.duration) &&
  e.duration! > 0 &&
  e.duration! <= MAX_TIME &&
  typeof e.color === "string" &&
  /^#[0-9a-f]{6}$/.test(e.color) &&
  isCurve(e.curve);

/** `value` as emitters data, or null if it isn't. The result has only the fields above, always in the same order. */
export function parseEmittersData(value: unknown): EmittersData | null {
  const { next, emitters } = (value ?? {}) as Partial<EmittersData>;
  if (!Number.isInteger(next) || next! < 0 || !Array.isArray(emitters) || emitters.length > MAX_EMITTERS || !emitters.every(isEmitter)) return null;
  if (new Set(emitters.map((e) => e.id)).size !== emitters.length || emitters.some((e) => e.id >= next!)) return null;
  // No two emitters are called the same.
  if (emitters.some((e, i) => !nameFree(emitters.slice(0, i), e.name))) return null;
  return {
    next: next!,
    emitters: emitters.map(({ id, name, duration, color, curve }) => ({ id, name, duration, color, curve: curve.map(({ x, y }) => ({ x, y })) as Curve })),
  };
}
