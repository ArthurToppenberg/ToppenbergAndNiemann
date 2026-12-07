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
};

export type TrussData = { pieces: PlacedPiece[] };

/** Far more than we own, and few enough that a save stays small. */
const MAX_PIECES = 500;

const isPiece = (p: Partial<PlacedPiece> | null): p is PlacedPiece =>
  typeof p?.id === "string" &&
  /^[a-z0-9]{1,16}$/.test(p.id) &&
  TRUSS_PIECES.some((t) => t.id === p.type) &&
  Array.isArray(p.position) &&
  p.position.length === 3 &&
  p.position.every(Number.isSafeInteger) &&
  Number.isInteger(p.turn) &&
  p.turn! >= 0 &&
  p.turn! < 24;

/**
 * `value` as truss data, or null if it isn't. The result has only the fields above, always in the same
 * order, so equal trusses give equal JSON: the database hands objects back with their keys reordered.
 */
export function parseTrussData(value: unknown): TrussData | null {
  const pieces = (value as Partial<TrussData> | null)?.pieces;
  if (!Array.isArray(pieces) || pieces.length > MAX_PIECES || !pieces.every(isPiece)) return null;
  if (new Set(pieces.map((p) => p.id)).size !== pieces.length) return null;
  return { pieces: pieces.map(({ id, type, position: [x, y, z], turn }) => ({ id, type, position: [x, y, z], turn })) };
}
