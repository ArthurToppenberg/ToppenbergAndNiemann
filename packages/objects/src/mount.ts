// Where a free-standing object or one on the truss sits in depth. Shared by the looks of the speaker and subwoofer.

import { HALF } from "@app/truss";

/** Centre of a free-standing part's depth range, or of its slot on the truss's front face. */
export const centreZ = (d: number, onTruss: boolean) => (onTruss ? HALF + 4 + d / 2 : 0);
