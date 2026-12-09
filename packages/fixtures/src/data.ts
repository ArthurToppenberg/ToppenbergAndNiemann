// What a universe saves of its lights: only the fixtures that were placed. No three.js here, so the server
// can check it.

import { parsePlaced, type PlacedPiece } from "@app/truss";
import { LIGHT_PIECES } from "./pieces";

/**
 * How a fixture is swung on its clamp, each in whole degrees from 0 to 359: `tilt` round the tube it is
 * clamped to, then `pan` and `roll` round the fixture's own other two axes. `position`, `turn` and `yaw` are
 * as before the swing.
 */
export type Swing = { tilt: number; pan: number; roll: number };
export type PlacedLight = PlacedPiece & Swing;

/** `position` is the middle of the fixture, `turn` and `yaw` as for a truss piece. */
export type LightsData = { fixtures: PlacedLight[] };

const isAngle = (angle: number) => Number.isInteger(angle) && angle >= 0 && angle < 360;

/** `value` as lights data, or null if it isn't. */
export function parseLightsData(value: unknown): LightsData | null {
  const given = (value as { fixtures?: (PlacedPiece & Partial<Swing>)[] } | null)?.fixtures;
  const placed = parsePlaced(given, LIGHT_PIECES);
  if (!placed) return null;
  // A light saved with only its tilt is not swung the other ways.
  const swings = given!.map(({ tilt, pan = 0, roll = 0 }) => ({ tilt: tilt as number, pan, roll }));
  if (!swings.every((s) => isAngle(s.tilt) && isAngle(s.pan) && isAngle(s.roll))) return null;
  return { fixtures: placed.map((f, i) => ({ ...f, ...swings[i] })) };
}
