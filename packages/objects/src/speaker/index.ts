// The speakers: names and sizes, in mm with y up from the floor (a front view). No three.js here; the look is
// in ./3d.

import { withNote, type Part } from "@app/render";

/** Published JBL EON700-series cabinet sizes: height × width × depth, mm. */
export const SPEAKERS = {
  EON710: { name: "JBL EON710", woofer: 10, h: 587, w: 332, d: 300 },
  EON712: { name: "JBL EON712", woofer: 12, h: 669, w: 382, d: 324 },
} as const;

export type SpeakerModel = keyof typeof SPEAKERS;

export function speaker(id: string, model: SpeakerModel, x: number, y: number, note?: string): Part<"speaker"> {
  const s = SPEAKERS[model];
  return {
    id,
    name: s.name,
    detail: withNote(`Aktiv højttaler, ${s.woofer}"`, note),
    kind: "speaker",
    x,
    y,
    w: s.w,
    h: s.h,
    d: s.d,
  };
}
