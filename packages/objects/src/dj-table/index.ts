// The DJ table and the gear on it: names and sizes, in mm with y up from the floor (a front view). No three.js
// here; the look is in ./3d.

import { metres, withNote, type Part } from "@app/render";

// Assumed size, not measured.
export const TABLE_WIDTH = 1500;

export const TABLE_HEIGHT = 1000;

/** Front to back, in the 3D view. */
export const TABLE_DEPTH = 700;

/**
 * The gear on the DJ table: two players with the mixer between them. Max external dimensions from
 * Pioneer DJ's operating instructions, width × height × depth, mm. The mixer's depth is with its
 * antenna pointing back.
 */
export const DJ_PLAYER = { name: "Pioneer DJ CDJ-3000", w: 329, h: 118, d: 453 } as const;

export const DJ_MIXER = { name: "Pioneer DJ DJM-A9", w: 407.4, h: 107.9, d: 458.3 } as const;

/** From the middle of the table to the middle of each player, with 40 mm between player and mixer. */
export const DJ_PLAYER_OFFSET = DJ_MIXER.w / 2 + 40 + DJ_PLAYER.w / 2;

export function djTable(id: string, x: number, note?: string): Part<"table"> {
  return {
    id,
    name: "DJ-bord",
    detail: withNote(
      `Ca. ${metres(TABLE_WIDTH)} bredt, ${metres(TABLE_HEIGHT)} højt`,
      note,
    ),
    kind: "table",
    x,
    y: 0,
    w: TABLE_WIDTH,
    h: TABLE_HEIGHT,
  };
}
