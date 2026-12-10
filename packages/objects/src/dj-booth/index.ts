// The DJ booth: the DJ table with its gear, and the DJ behind it. Its size, in mm with y up from the floor. No
// three.js here; the look is in ./3d. The booth's origin is on the floor in the middle of the table, and the
// crowd is towards +z.

import { metres, withNote, type Part } from "@app/render";
import { TABLE_DEPTH, TABLE_HEIGHT, TABLE_WIDTH } from "../dj-table";

/** The booth's id: its piece in the toolbox, and what a placed booth saves as its type. */
export const DJ_BOOTH_ID = "dj-booth";

/** How far behind the middle of the table the DJ's feet are. */
export const BOOTH_PERSON = 560;

export function djBooth(): Part<typeof DJ_BOOTH_ID> {
  return {
    id: DJ_BOOTH_ID,
    name: "DJ-booth",
    detail: withNote(`DJ-bord, ca. ${metres(TABLE_WIDTH)} bredt, med CDJ-3000, DJM-A9 og DJ`),
    kind: DJ_BOOTH_ID,
    x: -TABLE_WIDTH / 2,
    y: 0,
    w: TABLE_WIDTH,
    h: TABLE_HEIGHT,
    d: TABLE_DEPTH,
  };
}
