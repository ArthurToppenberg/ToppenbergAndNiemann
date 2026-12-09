// The subwoofer: name and size, in mm with y up from the floor (a front view). No three.js here; the look is
// in ./3d.

import { withNote, type Part } from "@app/render";

/**
 * 18" subwoofer, built as the Cubo 18 hybrid (freespeakerplans.com): 18 mm board, 620 × 620 × 650 mm
 * (H × W × D). The driver sits inside; the front has a closed upper panel and an open mouth below it.
 */
export const SUBWOOFER = {
  w: 620,
  h: 620,
  d: 650,
  /** Board thickness. */
  wall: 18,
  /** The mouth in the front: its bottom and top edge above the floor, in mm. Its sides are the walls. */
  mouthBottom: 18,
  mouthTop: 364,
} as const;

export function subwoofer(id: string, x: number, y: number, note?: string): Part<"subwoofer"> {
  return {
    id,
    name: "18 inch subwoofer",
    detail: withNote(`Subwoofer, 18", ${SUBWOOFER.h} × ${SUBWOOFER.w} × ${SUBWOOFER.d} mm`, note),
    kind: "subwoofer",
    x,
    y,
    w: SUBWOOFER.w,
    h: SUBWOOFER.h,
    d: SUBWOOFER.d,
  };
}
