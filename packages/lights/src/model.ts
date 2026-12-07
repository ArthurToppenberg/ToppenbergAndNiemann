// The lights we hang and stand: their names and sizes, in mm with y up from the floor (a front view).

import { withNote, type Part } from "@app/render";

export type LightKind = "euro" | "stairville" | "moving" | "par";

export type LightPart<Kind extends string = string> = Part<Kind> & {
  /** Lights only: independently addressable segments. */
  segments?: number;
};

const LIGHT_LENGTH = 1000;

const LIGHT_THICKNESS = 70;

export function euroLongLight(
  id: string,
  x: number,
  y: number,
  note?: string,
  direction: "horizontal" | "vertical" = "horizontal",
): LightPart<"euro"> {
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

export function euroShortLight(id: string, x: number, y: number, note?: string): LightPart<"euro"> {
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

/**
 * Stairville LED Bar 240/8 RGB DMX 30°, in mm. The manual gives 1064 × 65 × 88: `length`, `height` (the face
 * with the LEDs) and `foot` (taken to be the brackets' feet, front to back). The rest is measured off its
 * drawing and product photos: the housing is `body` long, end cap to end cap, and `depth` deep, and the
 * brackets hold its middle `reach` from what they are mounted on.
 * 3 rows of 80 LEDs: each of the 8 segments is 10 columns.
 */
export const STAIRVILLE = { length: 1064, height: 65, foot: 88, body: 1000, depth: 60, reach: 130, columns: 80, rows: 3, pitch: 12.1, rowPitch: 13.5, led: 10 };

export function stairville(
  id: string,
  x: number,
  y: number,
  direction: "horizontal" | "vertical",
  note?: string,
): LightPart<"stairville"> {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: "Stairville",
    detail: withNote("LED-bjælke, 1 m, 8 segmenter", note),
    kind: "stairville",
    segments: 8,
    x,
    y,
    w: horizontal ? STAIRVILLE.length : STAIRVILLE.height,
    h: horizontal ? STAIRVILLE.height : STAIRVILLE.length,
  };
}

// Assumed size, not measured.
const HEAD_WIDTH = 330;
const HEAD_HEIGHT = 450;

/** Moving head hung upside down from a truss; (x, y) is the bottom-left of its box. */
export function movingHead(id: string, x: number, y: number, note?: string): LightPart<"moving"> {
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

// Assumed size of a typical flat LED par with its bracket, not measured.
export function ledPar(id: string, x: number, y: number, note?: string): LightPart<"par"> {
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
