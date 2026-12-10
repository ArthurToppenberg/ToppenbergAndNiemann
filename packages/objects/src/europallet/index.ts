// The standard EUR pallet (EPAL 1, EN 13698-1): 1200 × 800 × 144 mm, 11 boards on 9 blocks (drawing.svg). Size in mm with
// y up from the floor. No three.js here; the look is in ./3d. The pallet's origin is on the floor in its middle,
// its long side along x.

import { withNote, type Part } from "@app/render";

/** The pallet's id: its piece in the toolbox, and what a placed pallet saves as its type. */
export const EUROPALLET_ID = "europallet";

export const EUROPALLET = { w: 1200, h: 144, d: 800 } as const;

export function europallet(): Part<typeof EUROPALLET_ID> {
  return {
    id: EUROPALLET_ID,
    name: "Europalle",
    detail: withNote(`EUR-palle, ${EUROPALLET.w} × ${EUROPALLET.d} × ${EUROPALLET.h} mm`),
    kind: EUROPALLET_ID,
    x: -EUROPALLET.w / 2,
    y: 0,
    w: EUROPALLET.w,
    h: EUROPALLET.h,
    d: EUROPALLET.d,
  };
}
