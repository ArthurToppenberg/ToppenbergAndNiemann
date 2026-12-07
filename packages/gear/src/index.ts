// Everything on a stage that is neither truss nor light: names and sizes, in mm with y up from the floor
// (a front view).

import { metres, withNote, type Part } from "@app/render";

export type GearKind = "smoke" | "speaker" | "subwoofer" | "table";

// Assumed size, not measured.
export const TABLE_WIDTH = 1500;

export const TABLE_HEIGHT = 1000;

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
