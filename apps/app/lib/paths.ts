// The paths of a universe: where the lights move through the scene. Used by server and browser.
import type { Point } from "@app/editor/show";

/** A path through the scene: its points in order, in mm, null until placed. Point n is called n + 1. */
export type Path = { id: number; name: string; points: (Point | null)[] };

/** `next` is the id the next path gets: ids are never used again, not even after a path is deleted. */
export type PathsData = { next: number; paths: Path[] };

/** The path that is selected, and which of its points has the arrows, if any. */
export type Selected = { id: number; point: number | null };

/** Far more than anyone makes, and few enough that a save stays small. */
const MAX_PATHS = 200;
const MAX_POINTS = 200;
export const MAX_NAME = 40;
/** The scene is about twenty metres wide: this is far outside it. */
const MAX_COORDINATE = 1_000_000;

/** The name of the nth path (from 0): A to Z, then AA, AB and so on. */
export function pathName(n: number): string {
  let name = "";
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

/** What two names are compared by: no two paths have the same one. */
const same = (name: string) => name.trim().toLowerCase();

/** Anything with a name that no other of its kind has: paths, and the effects. */
export type Named = { id: number; name: string };

/** Whether `name` is allowed for the path `id` (or a new one): something written, short enough, and not the name of another path. */
export function nameFree(paths: Named[], name: string, id?: number): boolean {
  const written = name.trim();
  return written.length > 0 && written.length <= MAX_NAME && !paths.some((p) => p.id !== id && same(p.name) === same(written));
}

/** The first of A, B, C … that no path is called. */
export function nextName(paths: Named[]): string {
  for (let n = 0; ; n++) if (nameFree(paths, pathName(n))) return pathName(n);
}

const isPoint = (p: unknown): p is Point => Array.isArray(p) && p.length === 3 && p.every((c) => typeof c === "number" && Number.isFinite(c) && Math.abs(c) <= MAX_COORDINATE);

const isPath = (p: Partial<Path> | null): p is Path =>
  Number.isInteger(p?.id) &&
  p!.id! >= 0 &&
  typeof p?.name === "string" &&
  p.name.trim().length > 0 &&
  p.name.length <= MAX_NAME &&
  Array.isArray(p.points) &&
  p.points.length <= MAX_POINTS &&
  p.points.every((point) => point === null || isPoint(point));

/** `value` as paths data, or null if it isn't. The result has only the fields above, always in the same order. */
export function parsePathsData(value: unknown): PathsData | null {
  const { next, paths } = (value ?? {}) as Partial<PathsData>;
  if (!Number.isInteger(next) || next! < 0 || !Array.isArray(paths) || paths.length > MAX_PATHS || !paths.every(isPath)) return null;
  if (new Set(paths.map((p) => p.id)).size !== paths.length || paths.some((p) => p.id >= next!)) return null;
  if (new Set(paths.map((p) => same(p.name))).size !== paths.length) return null;
  return { next: next!, paths: paths.map(({ id, name, points }) => ({ id, name, points: points.map((p) => (p ? [p[0], p[1], p[2]] : null)) })) };
}
