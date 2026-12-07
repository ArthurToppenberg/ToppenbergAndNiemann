// What a universe saves of its lights: only the fixtures that were placed. No three.js here, so the server
// can check it.

import { parsePlaced, type PlacedPiece } from "@app/truss";
import { LIGHT_PIECES } from "./pieces";

/** `position` is the middle of the fixture, `turn` as for a truss piece. */
export type LightsData = { fixtures: PlacedPiece[] };

/** `value` as lights data, or null if it isn't. */
export function parseLightsData(value: unknown): LightsData | null {
  const fixtures = parsePlaced((value as Partial<LightsData> | null)?.fixtures, LIGHT_PIECES);
  return fixtures && { fixtures };
}
