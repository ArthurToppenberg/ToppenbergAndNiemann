// What a universe saves of its truss: only the pieces that were placed. Sizes, looks and stock stay in
// code. No three.js here, so the server can check it.

import { TRUSS_PIECES } from "./pieces";

export type PlacedPiece = {
  /** Made in the browser when the piece is placed, and never changed. */
  id: string;
  /** A `TrussPiece` id. */
  type: string;
  /** Whole mm, in the editor's scene. */
  position: [number, number, number];
  /** Which of the editor's 24 quarter turns it stands in (`TURNS` in @app/editor). */
  turn: number;
  /** Whole degrees, 0 to 89, it is turned on from there about the vertical. */
  yaw: number;
};

export type TrussData = { pieces: PlacedPiece[] };

/** Far more than we own, and few enough that a save stays small. */
const MAX_PLACED = 500;

const isPlaced = (p: Partial<PlacedPiece> | null, types: { id: string }[]): p is PlacedPiece =>
  typeof p?.id === "string" &&
  /^[a-z0-9]{1,16}$/.test(p.id) &&
  types.some((t) => t.id === p.type) &&
  Array.isArray(p.position) &&
  p.position.length === 3 &&
  p.position.every(Number.isSafeInteger) &&
  Number.isInteger(p.turn) &&
  p.turn! >= 0 &&
  p.turn! < 24 &&
  Number.isInteger(p.yaw) &&
  p.yaw! >= 0 &&
  p.yaw! < 90;

/**
 * `value` as a list of placed things, each one of `types`, or null if it isn't. The result has only the
 * fields above, always in the same order, so equal lists give equal JSON: the database hands objects back
 * with their keys reordered. Used for the truss, and for the lights (@app/fixtures).
 */
export function parsePlaced(value: unknown, types: { id: string }[]): PlacedPiece[] | null {
  if (!Array.isArray(value) || value.length > MAX_PLACED || !value.every((p) => isPlaced(p, types))) return null;
  const placed = value as PlacedPiece[];
  if (new Set(placed.map((p) => p.id)).size !== placed.length) return null;
  return placed.map(({ id, type, position: [x, y, z], turn, yaw }) => ({ id, type, position: [x, y, z], turn, yaw }));
}

/** `value` as truss data, or null if it isn't. */
export function parseTrussData(value: unknown): TrussData | null {
  const pieces = parsePlaced((value as Partial<TrussData> | null)?.pieces, TRUSS_PIECES);
  return pieces && { pieces };
}
