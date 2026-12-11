// The parts of a universe, and how each one's data is checked. Used by the server and the browser.
import { parseLightsData } from "@app/fixtures";
import { NEW_UNIVERSE_OBJECTS, parseObjectsData } from "@app/objects";
import { parseTrussData } from "@app/truss";
import { parsePatchData } from "./patch.ts";
import { parseEffectsData } from "./effects.ts";
import { parseEmittersData } from "./emitters.ts";
import { parsePathsData } from "./paths.ts";

export const PARTS = {
  truss: { empty: { pieces: [] }, parse: parseTrussData },
  lights: { empty: { fixtures: [] }, parse: parseLightsData },
  objects: { empty: { objects: [] }, parse: parseObjectsData },
  patch: { empty: { fixtures: [] }, parse: parsePatchData },
  paths: { empty: { next: 0, paths: [] }, parse: parsePathsData },
  effects: { empty: { next: 0, effects: [] }, parse: parseEffectsData },
  emitters: { empty: { next: 0, emitters: [] }, parse: parseEmittersData },
};

export type Part = keyof typeof PARTS;

/** The parts a new universe starts with, by part name; any other part starts empty. */
export const NEW_UNIVERSE = { objects: NEW_UNIVERSE_OBJECTS };

export const isPart = (value: string): value is Part => Object.hasOwn(PARTS, value);

/**
 * A part's data as the JSON autosave compares, from what the database has (undefined when it has none).
 * Data that doesn't pass the check is kept as it is: the editor holds saving when it can't build it all.
 */
export const storedPart = (part: Part, data: unknown): string => JSON.stringify(data === undefined ? PARTS[part].empty : (PARTS[part].parse(data) ?? data));
