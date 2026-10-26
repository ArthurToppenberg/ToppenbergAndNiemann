// Building blocks for stage configurations, in mm with y up from the floor.
// To add a new configuration, compose parts with the builders below and wrap them
// in defineStage(); the diagram, parts panel and bill of materials all follow.
//
// Truss figures are typical F34-class square truss (290 x 290 mm profile, 50 x 2 mm
// chords, 20 mm braces, 500 mm corner legs). They are generic published values,
// not measured from our own pieces, so check them before relying on them.

export const PROFILE = 290;
export const CORNER_LEG = 500;

export type PartKind = "straight" | "corner" | "tee" | "euro" | "stairville" | "moving" | "table";

export type StagePart = {
  id: string;
  name: string;
  detail: string;
  kind: PartKind;
  /** Bounding box in mm, y up. */
  x: number;
  y: number;
  w: number;
  h: number;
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
  /** Bill of materials, e.g. "2× 2-way 90° corner". */
  summary: string[];
};

const profileDetail = `${PROFILE} × ${PROFILE} mm profile`;
const withNote = (detail: string, note?: string) => (note ? `${detail} · ${note}` : detail);

export const straightName = (mm: number) =>
  mm >= 1000 ? `Straight section, ${mm / 1000} m` : `Straight section, ${mm / 10} cm`;

/** Straight truss section with its bottom-left corner at (x, y). */
export function straight(
  id: string,
  x: number,
  y: number,
  length: number,
  direction: "horizontal" | "vertical",
  note?: string,
): StagePart {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: straightName(length),
    detail: withNote(`${length} mm · ${profileDetail}`, note),
    kind: "straight",
    x,
    y,
    w: horizontal ? length : PROFILE,
    h: horizontal ? PROFILE : length,
  };
}

/** 2-way 90° corner standing on the floor; `mirror` puts the outer corner on the right. */
export function corner(id: string, x: number, y: number, mirror = false, note?: string, flip = false): StagePart {
  return {
    id,
    name: "2-way 90° corner",
    detail: withNote(`${CORNER_LEG} × ${CORNER_LEG} mm legs · ${profileDetail}`, note),
    kind: "corner",
    x,
    y,
    w: CORNER_LEG,
    h: CORNER_LEG,
    mirror,
    flip,
  };
}

// Assumed to be 500 mm along the run, like the corner legs; not measured.
export const TEE_LENGTH = 500;

/** 3-way T junction in the run; its stem points away from the viewer. */
export function tee(id: string, x: number, y: number, note?: string): StagePart {
  return {
    id,
    name: "3-way T junction",
    detail: withNote(`${TEE_LENGTH} mm along the run, stem pointing back · ${profileDetail}`, note),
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
    name: "Euro light, long",
    detail: withNote("LED bar, 1 m, 4 segments", note),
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
    name: "Euro light, short",
    detail: withNote("LED bar, 50 cm, 1 segment", note),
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
    detail: withNote("LED bar, 1 m, 8 segments", note),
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
    detail: withNote("Moving head, hung from the truss", note),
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

export function djTable(id: string, x: number, note?: string): StagePart {
  return {
    id,
    name: "DJ table",
    detail: withNote(`About ${TABLE_WIDTH / 1000} m wide, ${TABLE_HEIGHT / 1000} m high`, note),
    kind: "table",
    x,
    y: 0,
    w: TABLE_WIDTH,
    h: TABLE_HEIGHT,
  };
}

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
    summary: [...required].map(([n, count]) => `${count}× ${n}`),
  };
}
