// Where every tube of our truss pieces runs, in mm in the front view's frame: x right, y up from the
// floor, z towards the viewer (a part with no `z` is centred on z = 0). Both renderers draw from this.
//
// The straight sections follow Global Truss's F34 drawings (SQ-4109 to SQ-4115), the junctions
// their product renders; see packages/stage-3d/research/README.md.

import { CORNER_LEG, PROFILE, TEE_STEM, type StagePart } from "./model";

export type Point = [number, number, number];
export type Tube = { from: Point; to: Point };
/** The end of a chord, with its receiver for a conical coupler. */
export type ChordEnd = {
  /** The middle of the end face. */
  at: Point;
  /** Unit vector out of the end. */
  out: Point;
  /** Unit vector from the middle of the profile out to this chord: the coupler pin goes in from there. */
  side: Point;
};
export type Truss = {
  chords: Tube[];
  braces: Tube[];
  ends: ChordEnd[];
  /** Where a chord turns, in a corner. */
  bends: Point[];
};

export const CHORD_R = 25;
export const BRACE_R = 10;
/** How much of each end of a chord is the receiver. */
export const RECEIVER = 50;

const HALF = PROFILE / 2;
/** From the middle of the profile to a chord's middle line, across and up. */
const E = HALF - CHORD_R;
/** From the end of a piece to the middle of the braces that frame that end. */
const END_FRAME = 80;
/** The four chords in cross-section, in order round the profile. */
const SQUARE: [number, number][] = [
  [E, E],
  [-E, E],
  [-E, -E],
  [E, -E],
];

/** A point given by its distance along a run and its offset across it. */
type Place = (s: number, a: number, b: number) => Point;

const between = (from: Point, to: Point): Point => {
  const d = to.map((v, i) => v - from[i]);
  const length = Math.hypot(...d);
  return d.map((v) => v / length) as Point;
};

/** The square of braces across the profile, `s` along the run. */
function endFrame(t: Truss, at: Place, s: number) {
  SQUARE.forEach((c, i) => t.braces.push({ from: at(s, ...c), to: at(s, ...SQUARE[(i + 1) % 4]) }));
}

/** The receivers of the four chords ending `s` along the run; `way` is the direction out of them. */
function receivers(t: Truss, at: Place, s: number, way: 1 | -1) {
  for (const c of SQUARE) {
    const end = at(s, ...c);
    t.ends.push({ at: end, out: between(end, at(s + way, ...c)), side: between(at(s, 0, 0), end) });
  }
}

/**
 * The diagonals of one face of a straight section, as the distances along it where each meets the
 * chords' middle lines. Under a metre there are two, in a V. From a metre up the two end diagonals
 * are fixed and the ones between them advance 250 mm each.
 */
function diagonals(length: number): [number, number][] {
  if (length < 1000) {
    // Measured on the chords' inner faces: from 122 along one chord to just short of the middle on the
    // other, 29 mm short on the 50 cm drawing and 20 on the 75 cm one.
    const meet = length / 2 - Math.max(20, Math.min(29, 29 - ((length - 500) * 9) / 250));
    const run = meet - 122;
    if (run <= 0) return [];
    const reach = (run * CHORD_R) / (2 * (E - CHORD_R));
    const [a, b] = [122 - reach, meet + reach];
    return [
      [a, b],
      [length - b, length - a],
    ];
  }
  const count = Math.max(3, Math.round(length / 250) - 1);
  const pitch = (length - 750) / (count - 2);
  const between = Array.from({ length: count - 2 }, (_, i): [number, number] => [375 + pitch * i, 375 + pitch * (i + 1)]);
  return [[91, 385], ...between, [length - 385, length - 91]];
}

/** A straight section: chords, a frame across each end and a zigzag of diagonals on all four faces. */
function run(t: Truss, at: Place, length: number) {
  for (const c of SQUARE) t.chords.push({ from: at(0, ...c), to: at(length, ...c) });
  receivers(t, at, 0, -1);
  receivers(t, at, length, 1);
  endFrame(t, at, END_FRAME);
  endFrame(t, at, length - END_FRAME);
  // Each chord is where one face's zigzag starts and the next face's turns, so opposite faces mirror
  // each other. The diagonals are counted from the far end.
  SQUARE.forEach((base, face) => {
    const apex = SQUARE[(face + 1) % 4];
    diagonals(length).forEach(([u0, u1], i) => {
      const [p, q] = i % 2 === 0 ? [base, apex] : [apex, base];
      t.braces.push({ from: at(length - u0, ...p), to: at(length - u1, ...q) });
    });
  });
}

/** A junction's side arm: four chords welded onto the chords of a run, framed and received at the far end. */
function arm(t: Truss, at: Place, length: number) {
  for (const c of SQUARE) t.chords.push({ from: at(0, ...c), to: at(length, ...c) });
  endFrame(t, at, length - END_FRAME);
  receivers(t, at, length, 1);
}

/** Front face of a truss part: the front plane is at HALF, `p.z` moves it back. */
const front = (p: StagePart) => HALF - (p.z ?? 0);

function straight(t: Truss, p: StagePart) {
  const d = p.d ?? PROFILE;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const cz = front(p) - HALF;
  if (d > Math.max(p.w, p.h)) run(t, (s, a, b) => [cx + b, cy + a, front(p) - s], d);
  else if (p.w > p.h) run(t, (s, a, b) => [p.x + s, cy + a, cz + b], p.w);
  else run(t, (s, a, b) => [cx - a, p.y + s, cz + b], p.h);
}

/**
 * 2-way 90° corner: two flat layers of L-shaped chords, one in front of the other. A post stands at
 * the outer and at the inner bend, each leg is framed at its end, and each leg has a diagonal in both
 * layers and one on its outer side.
 */
function corner(t: Truss, p: StagePart) {
  // Local coordinates: u from the outer side edge, v up from the floor, and z across the profile from
  // its middle. A depthwise corner turns this on its side: u runs back from the front face (from the
  // back face when mirrored), and z runs across in x.
  const Y = (v: number) => p.y + (p.flip ? CORNER_LEG - v : v);
  const zFront = front(p);
  const at = (u: number, v: number, z: number): Point =>
    p.depthwise
      ? [p.x + HALF + z, Y(v), p.mirror ? zFront - CORNER_LEG + u : zFront - u]
      : [p.mirror ? p.x + CORNER_LEG - u : p.x + u, Y(v), zFront - HALF + z];
  // The outer and the inner chord's middle line, from the corner's outer edges.
  const outer = CHORD_R;
  const inner = PROFILE - CHORD_R;
  const add = (from: Point, to: Point) => t.braces.push({ from, to });

  for (const k of [outer, inner]) {
    add(at(k, k, -E), at(k, k, E));
    for (const z of [-E, E]) t.bends.push(at(k, k, z));
  }
  const legs = [(s: number, across: number, z: number) => at(s, across, z), (s: number, across: number, z: number) => at(across, s, z)];
  legs.forEach((leg, i) => {
    const end = CORNER_LEG - END_FRAME;
    for (const across of [outer, inner]) {
      add(leg(end, across, -E), leg(end, across, E));
      for (const z of [-E, E]) {
        t.chords.push({ from: leg(across, across, z), to: leg(CORNER_LEG, across, z) });
        const tip = leg(CORNER_LEG, across, z);
        t.ends.push({ at: tip, out: between(tip, leg(CORNER_LEG + 1, across, z)), side: between(leg(CORNER_LEG, HALF, 0), tip) });
      }
    }
    for (const z of [-E, E]) {
      add(leg(end, outer, z), leg(end, inner, z));
      add(leg(135, outer, z), leg(385, inner, z));
    }
    const near = i === 0 ? E : -E;
    add(leg(125, outer, near), leg(340, outer, -near));
  });
}

/** 3-way T junction: a short straight section with an arm out of its back face. */
function tee(t: Truss, p: StagePart) {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const cz = front(p) - HALF;
  run(t, (s, a, b) => [p.x + s, cy + a, cz + b], p.w);
  arm(t, (s, a, b) => [cx + b, cy + a, cz - E - s], HALF + TEE_STEM - E);
}

/** 4-way junction: a short straight section with an arm up and one down. */
function cross(t: Truss, p: StagePart) {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const cz = front(p) - HALF;
  run(t, (s, a, b) => [p.x + s, cy + a, cz + b], p.w);
  arm(t, (s, a, b) => [cx - a, cy + E + s, cz + b], p.h / 2 - E);
  arm(t, (s, a, b) => [cx + a, cy - E - s, cz + b], p.h / 2 - E);
}

const builders = { straight, corner, tee, cross };

/** The tubes of a truss part (see `TRUSS_KINDS`); empty for anything else. */
export function truss(p: StagePart): Truss {
  const t: Truss = { chords: [], braces: [], ends: [], bends: [] };
  if (p.kind in builders) builders[p.kind as keyof typeof builders](t, p);
  return t;
}
