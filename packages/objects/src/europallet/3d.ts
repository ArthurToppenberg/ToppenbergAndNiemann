// The EUR pallet in 3D, from the drawing next to this file (drawing.svg, see README.md), in mm. From the floor up:
// 3 bottom boards along its length (22), 9 blocks (78), 3 stringer boards across its width (22) and 5 top boards
// along its length (22), 144 in all. The top boards' outer corners are chamfered. Nails are not counted: only the
// heads on the top are drawn.

import * as THREE from "three";
import { flat, type MaterialName } from "@app/render/3d";
import type { Model3D } from "@app/truss/3d";
import { EUROPALLET } from ".";

const BOARD = 22;
const BLOCK_HEIGHT = 78;
/** The corner of the outer top boards is cut off this far along each edge. */
const CHAMFER = 30;
const NAIL = { r: 4.5, rise: 0.6 };

/** Across the width (800): the bottom boards and the blocks on them. */
const ROWS: [number, number][] = [
  [0, 100],
  [327.5, 472.5],
  [700, 800],
];
/** Along the length (1200): the stringer boards and the blocks under them, 145 wide. */
const COLUMNS: [number, number][] = [
  [0, 145],
  [527.5, 672.5],
  [1055, 1200],
];
/** The five top boards across the width, 145 and 100 wide, evenly spaced. */
const TOP: [number, number][] = [
  [0, 145],
  [186.25, 286.25],
  [327.5, 472.5],
  [513.75, 613.75],
  [655, 800],
];

const BOTTOM_WOOD: MaterialName[] = ["woodDark", "wood", "woodDark"];
const STRINGER_WOOD: MaterialName[] = ["wood", "woodDark", "wood"];
const TOP_WOOD: MaterialName[] = ["wood", "woodPale", "woodDark", "woodPale", "wood"];

/** A top board from `z0` to `z1` and x0 to x1, from `y0` up `BOARD`, with its corners cut off where `cut` says. */
function topBoard(x0: number, x1: number, z0: number, z1: number, y0: number, cut: { near: boolean; far: boolean }) {
  const c = CHAMFER;
  // Drawn in x and -z: turned flat, that shape's y is minus the pallet's z.
  const points: [number, number][] = [
    [x0 + (cut.near ? c : 0), -z0],
    [x1 - (cut.near ? c : 0), -z0],
    ...(cut.near ? ([[x1, -z0 - c]] as [number, number][]) : []),
    ...(cut.far ? ([[x1, -z1 + c]] as [number, number][]) : []),
    [x1 - (cut.far ? c : 0), -z1],
    [x0 + (cut.far ? c : 0), -z1],
    ...(cut.far ? ([[x0, -z1 + c]] as [number, number][]) : []),
    ...(cut.near ? ([[x0, -z0 - c]] as [number, number][]) : []),
  ];
  const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: BOARD, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y0, 0);
  return geometry;
}

export const europallet: Model3D = (parts, p) => {
  const { w, d } = EUROPALLET;
  const x = (at: number) => p.x + at;
  const z = (at: number) => at - d / 2;
  const bottomTop = p.y + BOARD;
  const blocksTop = bottomTop + BLOCK_HEIGHT;
  const stringersTop = blocksTop + BOARD;
  const top = stringersTop + BOARD;

  ROWS.forEach(([a, b], i) => {
    parts.box(BOTTOM_WOOD[i], flat(x(0), x(w), p.y, bottomTop, z(a), z(b)));
    for (const [c, e] of COLUMNS) parts.box("pressedWood", flat(x(c), x(e), bottomTop, blocksTop, z(a), z(b)));
  });
  COLUMNS.forEach(([a, b], i) => parts.box(STRINGER_WOOD[i], flat(x(a), x(b), blocksTop, stringersTop, z(0), z(d))));
  TOP.forEach(([a, b], i) => {
    const outer = i === 0 || i === TOP.length - 1;
    parts.add(TOP_WOOD[i], topBoard(x(0), x(w), z(a), z(b), stringersTop, { near: outer && i === 0, far: outer && i !== 0 }));
    // Two nails where the board crosses each stringer.
    const nails = b - a > 120 ? [a + 30, b - 30] : [a + 50, b - 50];
    for (const [c, e] of COLUMNS) {
      for (const at of nails) {
        const middle = x((c + e) / 2);
        parts.tube("nail", [middle, top - 0.1, z(at)], [middle, top + NAIL.rise, z(at)], NAIL.r, 8);
      }
    }
  });
};
