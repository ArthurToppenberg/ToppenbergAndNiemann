// Building blocks for stage configurations, in mm with y up from the floor (a front view).
// Stages are designed as JSON files (see load.ts and stage.schema.json); the loader turns each
// entry into a part with the builders below, so names, sizes and details are never typed by hand.
//
// Truss figures are F34-class square truss (290 x 290 mm profile, 50 x 2 mm
// chords, 20 mm braces, 500 mm corner legs). They are Global Truss's published values,
// not measured from our own pieces, so check them before relying on them. Where the
// tubes run is in truss.ts.

import { metres, num } from "./format";

export const PROFILE = 290;
export const CORNER_LEG = 500;

export type PartKind =
  | "straight"
  | "corner"
  | "tee"
  | "cross"
  | "euro"
  | "stairville"
  | "moving"
  | "par"
  | "smoke"
  | "speaker"
  | "subwoofer"
  | "table";

export type StagePart = {
  id: string;
  /** The name doubles as the identity used for counting pieces (see `required`). */
  name: string;
  detail: string;
  kind: PartKind;
  /** Bounding box in mm, y up (the front view). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Depth front to back in mm, for the 3D view; truss and lights know their own. */
  d?: number;
  /**
   * Truss only: how far behind the rig's front face this part's front face is, in mm (default 0, the
   * front plane). Lets a run go backwards, like the third leg of a tripod.
   */
  z?: number;
  /** Corner only: the horizontal leg runs front to back instead of left to right. */
  depthwise?: boolean;
  /** Lights only: independently addressable segments. */
  segments?: number;
  /** Corner only: true when the outer corner is on the right-hand side. */
  mirror?: boolean;
  /** Corner only: true when the corner hangs from the top, outer corner up. */
  flip?: boolean;
};

export type StageModel = {
  id: string;
  name: string;
  parts: StagePart[];
  /** Overall bounding box in mm. */
  width: number;
  height: number;
  /** Pieces the stage needs, by part name. */
  required: Map<string, number>;
  /** Non-truss bill of materials, e.g. "4× Prolights Fury 400S moving head". */
  summary: string[];
};

const profileDetail = `${PROFILE} × ${PROFILE} mm profil`;
const withNote = (detail: string, note?: string): string => (note ? `${detail} · ${note}` : detail);

export const straightName = (mm: number): string => {
  const size = mm >= 1000 ? `${num(mm / 1000)} m` : `${mm / 10} cm`;
  return `Lige sektion, ${size}`;
};

export type Direction = "horizontal" | "vertical" | "depth";

/**
 * Straight truss section with its bottom-left corner at (x, y), `z` mm behind the front plane. A
 * "depth" section runs backwards from there, so the front view sees it end-on.
 */
export function straight(
  id: string,
  x: number,
  y: number,
  length: number,
  direction: Direction,
  note?: string,
  z?: number,
): StagePart {
  const horizontal = direction === "horizontal";
  if (direction === "depth") {
    return {
      id,
      name: straightName(length),
      detail: withNote(`${length} mm, bagud · ${profileDetail}`, note),
      kind: "straight",
      x,
      y,
      w: PROFILE,
      h: PROFILE,
      d: length,
      z,
    };
  }
  return {
    id,
    name: straightName(length),
    detail: withNote(`${length} mm · ${profileDetail}`, note),
    kind: "straight",
    x,
    y,
    w: horizontal ? length : PROFILE,
    h: horizontal ? PROFILE : length,
    z,
  };
}

/**
 * 2-way 90° corner standing on the floor; `mirror` puts the outer corner on the right. A `depthwise`
 * corner turns a run that goes backwards: its horizontal leg runs front to back, and `mirror` puts the
 * outer corner at the back.
 */
export function corner(
  id: string,
  x: number,
  y: number,
  mirror = false,
  note?: string,
  flip = false,
  z?: number,
  depthwise = false,
): StagePart {
  return {
    id,
    name: "2-vejs 90°-hjørne",
    detail: withNote(
      `${CORNER_LEG} × ${CORNER_LEG} mm ben · ${profileDetail}`,
      note,
    ),
    kind: "corner",
    x,
    y,
    w: depthwise ? PROFILE : CORNER_LEG,
    h: CORNER_LEG,
    d: depthwise ? CORNER_LEG : PROFILE,
    mirror,
    flip,
    z,
    depthwise,
  };
}

// Assumed to be 500 mm along the run, like the corner legs; not measured.
export const TEE_LENGTH = 500;
/** How far the T's stem reaches behind the run's back face (assumed). A run going back starts here. */
export const TEE_STEM = (TEE_LENGTH - PROFILE) / 2 + 100;

/** 3-way T junction in the run; its stem points away from the viewer. */
export function tee(id: string, x: number, y: number, note?: string): StagePart {
  return {
    id,
    name: "3-vejs T-samling",
    detail: withNote(
      `${TEE_LENGTH} mm langs løbet, stammen peger bagud · ${profileDetail}`,
      note,
    ),
    kind: "tee",
    x,
    y,
    w: TEE_LENGTH,
    h: PROFILE,
  };
}

const LIGHT_LENGTH = 1000;
const LIGHT_THICKNESS = 70;

export function euroLongLight(
  id: string,
  x: number,
  y: number,
  note?: string,
  direction: "horizontal" | "vertical" = "horizontal",
): StagePart {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: "Euro-lys, lang",
    detail: withNote("LED-bjælke, 1 m, 4 segmenter", note),
    kind: "euro",
    segments: 4,
    x,
    y,
    w: horizontal ? LIGHT_LENGTH : LIGHT_THICKNESS,
    h: horizontal ? LIGHT_THICKNESS : LIGHT_LENGTH,
  };
}

export function euroShortLight(id: string, x: number, y: number, note?: string): StagePart {
  return {
    id,
    name: "Euro-lys, kort",
    detail: withNote("LED-bjælke, 50 cm, 1 segment", note),
    kind: "euro",
    segments: 1,
    x,
    y,
    w: 500,
    h: LIGHT_THICKNESS,
  };
}

export function stairville(
  id: string,
  x: number,
  y: number,
  direction: "horizontal" | "vertical",
  note?: string,
): StagePart {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: "Stairville",
    detail: withNote("LED-bjælke, 1 m, 8 segmenter", note),
    kind: "stairville",
    segments: 8,
    x,
    y,
    w: horizontal ? LIGHT_LENGTH : LIGHT_THICKNESS,
    h: horizontal ? LIGHT_THICKNESS : LIGHT_LENGTH,
  };
}

// Assumed size, not measured.
const HEAD_WIDTH = 330;
const HEAD_HEIGHT = 450;

/** Moving head hung upside down from a truss; (x, y) is the bottom-left of its box. */
export function movingHead(id: string, x: number, y: number, note?: string): StagePart {
  return {
    id,
    name: "Prolights Fury 400S moving head",
    detail: withNote("Moving head, hængt under truss", note),
    kind: "moving",
    x,
    y,
    w: HEAD_WIDTH,
    h: HEAD_HEIGHT,
  };
}
export const HEAD_BOX = { w: HEAD_WIDTH, h: HEAD_HEIGHT };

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

export function djTable(id: string, x: number, note?: string): StagePart {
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

/** 4-way junction (Nixpro): a flat cross with four 250 mm arms in the plane of the front view. */
export const CROSS_SIZE = 500;
export function cross(id: string, x: number, y: number, note?: string): StagePart {
  return {
    id,
    name: "4-vejs samling (Nixpro)",
    detail: withNote(`${CROSS_SIZE} × ${CROSS_SIZE} mm · ${profileDetail}`, note),
    kind: "cross",
    x,
    y,
    w: CROSS_SIZE,
    h: CROSS_SIZE,
  };
}

// Assumed size of a typical flat LED par with its bracket, not measured.
export function ledPar(id: string, x: number, y: number, note?: string): StagePart {
  return {
    id,
    name: "LED flat par RGB",
    detail: withNote("LED-par, RGB", note),
    kind: "par",
    x,
    y,
    w: 200,
    h: 240,
    d: 110,
  };
}

// Assumed size of a typical 1500 W-class smoke machine, not measured.
export function smokeMachine(id: string, x: number, y: number, note?: string): StagePart {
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

export function speaker(id: string, model: SpeakerModel, x: number, y: number, note?: string): StagePart {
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

export function subwoofer(id: string, x: number, y: number, note?: string): StagePart {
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

export const TRUSS_KINDS: PartKind[] = ["straight", "corner", "tee", "cross"];

export function defineStage(id: string, name: string, parts: StagePart[]): StageModel {
  const required = new Map<string, number>();
  for (const p of parts) required.set(p.name, (required.get(p.name) ?? 0) + 1);
  return {
    id,
    name,
    parts,
    width: Math.max(...parts.map((p) => p.x + p.w)),
    height: Math.max(...parts.map((p) => p.y + p.h)),
    required,
    summary: [...required]
      .filter(([n]) => !TRUSS_KINDS.includes(parts.find((p) => p.name === n)!.kind))
      .map(([n, count]) => `${count}× ${n}`),
  };
}
