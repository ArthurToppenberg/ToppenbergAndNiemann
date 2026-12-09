// The lights of the website's stage designs: the euro lights, the moving head and the flat par, with their
// names and sizes, in mm with y up from the floor (a front view). The Stairville is the fixture of @app/fixtures.

import { fixtureById, type LightPart } from "@app/fixtures";
import { withNote } from "@app/render";

const bar = fixtureById("stairville")!;

export type LightKind = "euro" | "stairville" | "moving" | "par";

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

/** The Stairville, in either direction. Its own data (the name, size and segments) is the fixture's in @app/fixtures. */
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
    name: bar.name,
    detail: withNote(bar.detail, note),
    kind: "stairville",
    segments: bar.profile.emitters.length,
    x,
    y,
    w: horizontal ? bar.width : bar.height,
    h: horizontal ? bar.height : bar.width,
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
