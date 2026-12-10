// The objects the editor can place, and how many of each. No three.js here, so the toolbox can list them
// without downloading it.

import type { TrussPiece } from "@app/truss";
import type { Part } from "@app/render";
import { djBooth } from "./dj-booth";
import { europallet } from "./europallet";

/** Like a truss piece, but with no ends to join by. */
export type ObjectPiece = Omit<TrussPiece, "part"> & { part: Part; object: true };

/** Its origin on the floor in the middle of it. */
const pieceOf = (part: Part): ObjectPiece => ({ id: part.id, name: part.name, part, ports: [], object: true });

export const OBJECT_PIECES: ObjectPiece[] = [djBooth(), europallet()].map(pieceOf);

/** How many of each object can be placed, by piece id: as many as you like. */
export const OBJECT_STOCK: Record<string, number> = Object.fromEntries(OBJECT_PIECES.map((p) => [p.id, Number.POSITIVE_INFINITY]));
