// The lights the editor can place, and how many of each we own. No three.js here, so the toolbox can list
// them without downloading it.

import type { TrussPiece } from "@app/truss";
import { FIXTURES } from "./fixtures";
import type { Fixture, LightPart } from "./types";

/** Like a truss piece, but with no ends to join by. */
export type LightPiece = Omit<TrussPiece, "part"> & { part: LightPart; light: true };

/** Its middle in the origin. */
const pieceOf = (f: Fixture): LightPiece => ({
  id: f.id,
  name: f.name,
  part: { id: f.id, name: f.name, detail: f.detail, kind: f.id, segments: f.profile.emitters.length, x: -f.width / 2, y: -f.height / 2, w: f.width, h: f.height },
  ports: [],
  light: true,
});

export const LIGHT_PIECES: LightPiece[] = FIXTURES.map(pieceOf);

/** How many of each light we own, by piece id. The website lists them; the editor places no more. */
export const LIGHT_STOCK: Record<string, number> = Object.fromEntries(FIXTURES.map((f) => [f.id, f.stock]));
