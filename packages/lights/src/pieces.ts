// The lights the editor can place, and how many of each we own. No three.js here, so the toolbox can list
// them without downloading it.

import type { TrussPiece } from "@app/truss";
import { STAIRVILLE, stairville, type LightPart } from "./model";

/** Like a truss piece, but with no ends to join by. */
export type LightPiece = Omit<TrussPiece, "part"> & { part: LightPart<"stairville">; light: true };

// Its middle in the origin.
const bar = stairville("stairville", -STAIRVILLE.length / 2, -STAIRVILLE.height / 2, "horizontal");

export const LIGHT_PIECES: LightPiece[] = [{ id: bar.id, name: bar.name, part: bar, ports: [], light: true }];

/** How many of each light we own, by piece id. The website lists them; the editor places no more. */
export const LIGHT_STOCK: Record<string, number> = { stairville: 2 };

/** How many DMX channels each light takes, by piece id. The Stairville is always run in its 24-channel mode. */
export const DMX_CHANNELS: Record<string, number> = { stairville: 24 };
