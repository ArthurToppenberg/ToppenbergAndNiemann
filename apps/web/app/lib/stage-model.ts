// Building blocks for stage configurations, in mm with y up from the floor.
// To add a new configuration, compose parts with the builders below and wrap them
// in defineStage(); the diagram, parts panel and bill of materials all follow.
//
// Truss figures are typical F34-class square truss (290 x 290 mm profile, 50 x 2 mm
// chords, 20 mm braces, 500 mm corner legs). They are generic published values,
// not measured from our own pieces, so check them before relying on them.

import { byLang, metres, num, type L } from "./i18n.ts";

export const PROFILE = 290;
export const CORNER_LEG = 500;

export type PartKind = "straight" | "corner" | "tee" | "euro" | "stairville" | "moving" | "table";

export type StagePart = {
  id: string;
  /** English name doubles as the identity used for counting pieces. */
  name: L;
  detail: L;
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
  name: L;
  parts: StagePart[];
  /** Overall bounding box in mm. */
  width: number;
  height: number;
  /** Pieces the stage needs, by English part name. */
  required: Map<string, number>;
  /** Non-truss bill of materials, e.g. "4× Prolights Fury 400S moving head". */
  summary: L[];
};

const profileDetail = byLang((l) => `${PROFILE} × ${PROFILE} mm ${l === "da" ? "profil" : "profile"}`);
const withNote = (detail: L, note?: L): L =>
  note ? byLang((l) => `${detail[l]} · ${note[l]}`) : detail;

export const straightName = (mm: number): L =>
  byLang((l) => {
    const size = mm >= 1000 ? `${num(l, mm / 1000)} m` : `${mm / 10} cm`;
    return `${l === "da" ? "Lige sektion" : "Straight section"}, ${size}`;
  });

/** Straight truss section with its bottom-left corner at (x, y). */
export function straight(
  id: string,
  x: number,
  y: number,
  length: number,
  direction: "horizontal" | "vertical",
  note?: L,
): StagePart {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: straightName(length),
    detail: withNote(byLang((l) => `${length} mm · ${profileDetail[l]}`), note),
    kind: "straight",
    x,
    y,
    w: horizontal ? length : PROFILE,
    h: horizontal ? PROFILE : length,
  };
}

/** 2-way 90° corner standing on the floor; `mirror` puts the outer corner on the right. */
export function corner(id: string, x: number, y: number, mirror = false, note?: L, flip = false): StagePart {
  return {
    id,
    name: { da: "2-vejs 90°-hjørne", en: "2-way 90° corner" },
    detail: withNote(
      byLang((l) => `${CORNER_LEG} × ${CORNER_LEG} mm ${l === "da" ? "ben" : "legs"} · ${profileDetail[l]}`),
      note,
    ),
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
export function tee(id: string, x: number, y: number, note?: L): StagePart {
  return {
    id,
    name: { da: "3-vejs T-samling", en: "3-way T junction" },
    detail: withNote(
      byLang((l) =>
        l === "da"
          ? `${TEE_LENGTH} mm langs løbet, stammen peger bagud · ${profileDetail[l]}`
          : `${TEE_LENGTH} mm along the run, stem pointing back · ${profileDetail[l]}`,
      ),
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
  note?: L,
  direction: "horizontal" | "vertical" = "horizontal",
): StagePart {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: { da: "Euro-lys, lang", en: "Euro light, long" },
    detail: withNote({ da: "LED-bjælke, 1 m, 4 segmenter", en: "LED bar, 1 m, 4 segments" }, note),
    kind: "euro",
    segments: 4,
    x,
    y,
    w: horizontal ? LIGHT_LENGTH : LIGHT_THICKNESS,
    h: horizontal ? LIGHT_THICKNESS : LIGHT_LENGTH,
  };
}

export function euroShortLight(id: string, x: number, y: number, note?: L): StagePart {
  return {
    id,
    name: { da: "Euro-lys, kort", en: "Euro light, short" },
    detail: withNote({ da: "LED-bjælke, 50 cm, 1 segment", en: "LED bar, 50 cm, 1 segment" }, note),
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
  note?: L,
): StagePart {
  const horizontal = direction === "horizontal";
  return {
    id,
    name: { da: "Stairville", en: "Stairville" },
    detail: withNote({ da: "LED-bjælke, 1 m, 8 segmenter", en: "LED bar, 1 m, 8 segments" }, note),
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
export function movingHead(id: string, x: number, y: number, note?: L): StagePart {
  return {
    id,
    name: { da: "Prolights Fury 400S moving head", en: "Prolights Fury 400S moving head" },
    detail: withNote({ da: "Moving head, hængt under truss", en: "Moving head, hung from the truss" }, note),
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

export function djTable(id: string, x: number, note?: L): StagePart {
  return {
    id,
    name: { da: "DJ-bord", en: "DJ table" },
    detail: withNote(
      byLang((l) =>
        l === "da"
          ? `Ca. ${metres(l, TABLE_WIDTH)} bredt, ${metres(l, TABLE_HEIGHT)} højt`
          : `About ${metres(l, TABLE_WIDTH)} wide, ${metres(l, TABLE_HEIGHT)} high`,
      ),
      note,
    ),
    kind: "table",
    x,
    y: 0,
    w: TABLE_WIDTH,
    h: TABLE_HEIGHT,
  };
}

const TRUSS_KINDS: PartKind[] = ["straight", "corner", "tee"];

export function defineStage(id: string, name: L, parts: StagePart[]): StageModel {
  const required = new Map<string, number>();
  const names = new Map<string, L>();
  for (const p of parts) {
    required.set(p.name.en, (required.get(p.name.en) ?? 0) + 1);
    names.set(p.name.en, p.name);
  }
  return {
    id,
    name,
    parts,
    width: Math.max(...parts.map((p) => p.x + p.w)),
    height: Math.max(...parts.map((p) => p.y + p.h)),
    required,
    summary: [...required]
      .filter(([n]) => !TRUSS_KINDS.includes(parts.find((p) => p.name.en === n)!.kind))
      .map(([n, count]) => byLang((l) => `${count}× ${names.get(n)![l]}`)),
  };
}
