// The smoke machine: name and size, in mm with y up from the floor (a front view). No three.js here; the look
// is in ./3d.

import { withNote, type Part } from "@app/render";

// Assumed size of a typical 1500 W-class smoke machine, not measured.
export function smokeMachine(id: string, x: number, y: number, note?: string): Part<"smoke"> {
  return {
    id,
    name: "Røgmaskine",
    detail: withNote("Røgmaskine", note),
    kind: "smoke",
    x,
    y,
    w: 260,
    h: 220,
    d: 480,
  };
}
