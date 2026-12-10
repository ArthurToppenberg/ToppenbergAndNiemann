// The DJ table behind the rig, with two CDJ-3000 players and a DJM-A9 mixer on top (see @app/truss/3d for the
// depth conventions).

import { flat } from "@app/render/3d";
import { HALF } from "@app/truss";
import type { Model3D } from "@app/truss/3d";
import { DJ_PLAYER_OFFSET, TABLE_DEPTH } from ".";
import { player } from "./cdj-3000";
import { mixer } from "./djm-a9";

const TABLE_Z: [number, number] = [-HALF - 150 - TABLE_DEPTH, -HALF - 150];

/** How far in from the DJ's edge of the table the gear's front edges are. */
const GEAR_INSET = 110;

/** A DJ table whose back edge is at `z0` and front edge at `z1`, with two CDJ-3000 players and a DJM-A9 mixer on top. */
const tableBetween =
  ([z0, z1]: [number, number]): Model3D =>
  (parts, p) => {
    const top = p.y + p.h;
    const slab = 45;
    parts.box("table", flat(p.x, p.x + p.w, top - slab, top, z0, z1));
    const leg = 40;
    const inset = 60;
    for (const x of [p.x + inset, p.x + p.w - inset - leg]) {
      for (const z of [z0 + inset, z1 - inset - leg]) parts.box("table", flat(x, x + leg, p.y, top - slab, z, z + leg));
    }
    // The DJ stands behind the table facing the crowd (+z), so their left is towards +x.
    const middle = p.x + p.w / 2;
    const place = (x: number) => ({ x, y: top, z: z0 + GEAR_INSET });
    for (const side of [-1, 1]) player(parts, place(middle + side * DJ_PLAYER_OFFSET));
    mixer(parts, place(middle));
  };

/** DJ table behind the rig. */
export const table: Model3D = tableBetween(TABLE_Z);

/** The table with its middle, front to back, at `z`. */
export const tableAt = (z: number): Model3D => tableBetween([z - TABLE_DEPTH / 2, z + TABLE_DEPTH / 2]);
