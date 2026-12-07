// What a universe saves of its lights: only the fixtures that were placed. No three.js here, so the server
// can check it.

import { parsePlaced, type PlacedPiece } from "@app/truss";
import { LIGHT_PIECES } from "./pieces";

/**
 * `tilt` is how far, in whole degrees from 0 to 359, the fixture is swung round the tube it is clamped to.
 * `position`, `turn` and `yaw` are as before the swing.
 */
export type PlacedLight = PlacedPiece & { tilt: number };

/** `position` is the middle of the fixture, `turn` and `yaw` as for a truss piece. */
export type LightsData = { fixtures: PlacedLight[] };

const isTilt = (tilt: number) => Number.isInteger(tilt) && tilt >= 0 && tilt < 360;

/** `value` as lights data, or null if it isn't. */
export function parseLightsData(value: unknown): LightsData | null {
  const given = (value as Partial<LightsData> | null)?.fixtures;
  const placed = parsePlaced(given, LIGHT_PIECES);
  if (!placed || !given!.every((f) => isTilt(f.tilt))) return null;
  return { fixtures: placed.map((f, i) => ({ ...f, tilt: given![i].tilt })) };
}
