// What a universe saves of its objects: only the ones that were placed. No three.js here, so the server can
// check it.

import { parsePlaced, type PlacedPiece } from "@app/truss";
import { DJ_BOOTH_ID } from "./dj-booth";
import { OBJECT_PIECES } from "./pieces";

/** `position` is where the object's origin is, `turn` and `yaw` as for a truss piece. */
export type ObjectsData = { objects: PlacedPiece[] };

/** What a new universe starts with: the DJ booth in the middle. */
export const NEW_UNIVERSE_OBJECTS: ObjectsData = { objects: [{ id: "djbooth0", type: DJ_BOOTH_ID, position: [0, 0, 0], turn: 0, yaw: 0 }] };

/** `value` as objects data, or null if it isn't. */
export function parseObjectsData(value: unknown): ObjectsData | null {
  const objects = parsePlaced((value as Partial<ObjectsData> | null)?.objects, OBJECT_PIECES);
  return objects && { objects };
}
