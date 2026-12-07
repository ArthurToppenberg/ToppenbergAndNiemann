// Our truss pieces, in mm with y up from the floor (a front view).
//
// Truss figures are F34-class square truss (290 x 290 mm profile, 50 x 2 mm
// chords, 20 mm braces, 500 mm corner legs). They are Global Truss's published values,
// not measured from our own pieces, so check them before relying on them. Where the
// tubes run is in truss.ts.

import { num, withNote, type Part } from "@app/render";

export const PROFILE = 290;

export const HALF = PROFILE / 2;

export const CORNER_LEG = 500;

export type TrussKind = "straight" | "corner" | "tee" | "cross";

export type TrussPart<Kind extends string = string> = Part<Kind> & {
  /**
   * Truss only: how far behind the rig's front face this part's front face is, in mm (default 0, the
   * front plane). Lets a run go backwards, like the third leg of a tripod.
   */
  z?: number;
  /** Corner only: the horizontal leg runs front to back instead of left to right. */
  depthwise?: boolean;
  /** Corner only: true when the outer corner is on the right-hand side. */
  mirror?: boolean;
  /** Corner only: true when the corner hangs from the top, outer corner up. */
  flip?: boolean;
};

const profileDetail = `${PROFILE} × ${PROFILE} mm profil`;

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
): TrussPart<"straight"> {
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
): TrussPart<"corner"> {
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
export function tee(id: string, x: number, y: number, note?: string): TrussPart<"tee"> {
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

/** 4-way junction (Nixpro): a flat cross with four 250 mm arms in the plane of the front view. */
export const CROSS_SIZE = 500;

export function cross(id: string, x: number, y: number, note?: string): TrussPart<"cross"> {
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

export const TRUSS_KINDS: string[] = ["straight", "corner", "tee", "cross"];
