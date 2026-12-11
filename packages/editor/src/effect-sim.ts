// What an effect does, as a function of time and nothing else: where its volume is at a moment, and what every
// light shows at that moment. No scene, no clock and no frames in it: ask it for any time, in any order, and it
// answers the same, so a late or skipped frame can't make an emitter miss its hit. The 3D view and the DMX output
// both ask it; only the answer is drawn or sent. The scene is in mm, y up.
//
// A hit is when the volume meets an emitter. Its times are worked out once, from the geometry: the plane stands
// across the path, so it meets an emitter at the distance along the path where it first touches the emitter's box
// (and goes through it by the box's far side). Everything after that is arithmetic on the time.

import { curveAt, type Curve } from "./curve";
import { emitterFunctions } from "./emitter-functions";
import { EMITTER_DEPTH, isLight, posed, restoreAll } from "./design";
import { fixtureById, type LightsData } from "@app/fixtures";
import type { TrussData } from "@app/truss";

/** What the volume does when it gets to the end of its path: stop, start again, or turn and come back. */
export type EffectMode = "once" | "repeat" | "pingpong";

/** What an effect does, apart from the stage it does it on. */
export type EffectSpec = {
  /** The points of the path, in mm, in order. */
  points: [number, number, number][];
  /** Seconds the volume takes along the whole path (shortened by `trim`). */
  time: number;
  mode: EffectMode;
  /** What a light does when the volume hits it: its curve (intensity over `duration` seconds) and the colour it shows, #rrggbb. */
  emitter: { duration: number; color: string; curve: Curve };
  /** The path is cut down to the part from the near edge of the first emitter the volume meets to the far edge of the last. */
  trim: boolean;
};

/** Where the volume is: a point it passes through and the way it is going, which is what a plane stands across. */
export type Pose = { at: [number, number, number]; direction: [number, number, number] };

export type EffectSim = {
  /** Seconds from the start when it is over: the volume has gone its way and the last emitter has faded off. Infinity if it goes on. */
  endsAt: number;
  /** Puts where the volume is at `t` seconds from the start into `out`. */
  pose: (t: number, out: Pose) => void;
  /** What every light shows at `t` seconds: the level of each channel in the order of its profile, by the light's id (every placed light is in it). The same object is filled in again at each call: use it before the next. */
  levels: (t: number) => Record<string, number[]>;
};

type Vec = [number, number, number];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = (a: Vec) => Math.hypot(a[0], a[1], a[2]);

/** What an emitter's light shows, and when the volume hits it. */
type Hit = {
  /** Where in the light's levels each of its colours goes: 0 red, 1 green, 2 blue, 3 dimmer. */
  slots: { into: number[]; at: number; kind: 0 | 1 | 2 | 3 }[];
  /** Each time the volume goes through it, from where it meets it to where it has gone through it, as parts of the way along the path (0 to 1). */
  passes: { enter: number; leave: number }[];
};

/** The sim of `spec` on this stage, or null if the path has no two points apart to go between. */
export function buildEffectSim(truss: TrussData, lights: LightsData, spec: EffectSpec): EffectSim | null {
  // The path as straight pieces, leaving out points on the one before.
  const points: Vec[] = [];
  for (const p of spec.points) if (points.length === 0 || length(sub(p, points.at(-1)!)) >= 1) points.push(p);
  if (points.length < 2) return null;
  const pieces = points.slice(1).map((p, i) => ({ from: points[i], length: length(sub(p, points[i])), offset: 0, direction: [0, 0, 0] as Vec }));
  let whole = 0;
  for (const [i, piece] of pieces.entries()) {
    piece.offset = whole;
    piece.direction = sub(points[i + 1], points[i]).map((v) => v / piece.length) as Vec;
    whole += piece.length;
  }

  // Every emitter of every placed light: where it is, how far it reaches along a direction, and which channels it lights.
  const levels: Record<string, number[]> = {};
  const rgb: Vec = [1, 3, 5].map((i) => parseInt(spec.emitter.color.slice(i, i + 2), 16)) as Vec;
  const emitters: { hit: Hit; centre: Vec; axes: Vec[]; half: Vec }[] = [];
  for (const placed of restoreAll(truss, lights, { objects: [] })) {
    const fixture = isLight(placed.piece) ? fixtureById(placed.piece.id) : undefined;
    if (!fixture) continue;
    const { profile } = fixture;
    const into = (levels[placed.id] = new Array(profile.channels.length).fill(0));
    const { position, quaternion } = posed(placed);
    const turn = (x: number, y: number, z: number): Vec => {
      // The turn of the light, written out: q * v * q^-1.
      const { x: qx, y: qy, z: qz, w: qw } = quaternion;
      const tx = 2 * (qy * z - qz * y);
      const ty = 2 * (qz * x - qx * z);
      const tz = 2 * (qx * y - qy * x);
      return [x + qw * tx + (qy * tz - qz * ty), y + qw * ty + (qz * tx - qx * tz), z + qw * tz + (qx * ty - qy * tx)];
    };
    const axes = [turn(1, 0, 0), turn(0, 1, 0), turn(0, 0, 1)];
    for (const emitter of profile.emitters) {
      const local = turn(...emitter.position);
      const slots = emitter.channels.flatMap((number) => {
        const kind = emitterFunctions[profile.channels[number - 1]?.function];
        return kind === undefined ? [] : [{ into, at: number - 1, kind }];
      });
      emitters.push({
        hit: { slots, passes: [] },
        centre: [position.x + local[0], position.y + local[1], position.z + local[2]],
        axes,
        half: [emitter.size[0] / 2, emitter.size[1] / 2, EMITTER_DEPTH / 2],
      });
    }
  }

  // Where along the path (in mm) the plane touches each emitter's box, and where it has gone through it.
  const touches = emitters.flatMap((emitter) =>
    pieces.flatMap((piece) => {
      const along = dot(sub(emitter.centre, piece.from), piece.direction);
      const reach = emitter.axes.reduce((sum, axis, i) => sum + Math.abs(dot(axis, piece.direction)) * emitter.half[i], 0);
      const from = Math.max(along - reach, 0);
      const to = Math.min(along + reach, piece.length);
      return from <= to ? [{ emitter, from: piece.offset + from, to: piece.offset + to }] : [];
    }),
  );
  // Trimmed, the path is from the first touch to the end of the last emitter, and goes on through it.
  let start = 0;
  let end = whole;
  if (spec.trim && touches.length > 0) {
    const first = Math.min(...touches.map((t) => t.from));
    const last = Math.max(...touches.map((t) => t.to));
    if (last - first >= 1) [start, end] = [first, last];
  }
  const way = end - start;
  for (const { emitter, from, to } of touches) emitter.hit.passes.push({ enter: (from - start) / way, leave: (to - start) / way });

  const { time, mode } = spec;
  const { duration, curve } = spec.emitter;
  /** How long into the duration the curve goes before it holds, while the volume is in contact. */
  const hold = curve[1].x * duration;
  const hits = emitters.map((e) => e.hit);
  /** How long the curve takes once the volume has been in contact for `contact` seconds: the time in contact over the hold is spent waiting. */
  const lasts = (contact: number) => duration + Math.max(0, contact - hold);
  // Over when the volume has gone its way and the last emitter has played its curve. An emitter whose curve ends above 0 stays lit, so it is never over.
  const endsAt =
    mode === "once" && curve[2].y === 0
      ? Math.max(time, ...hits.flatMap((h) => h.passes.map((p) => p.enter * time + lasts((p.leave - p.enter) * time))))
      : Infinity;

  /** How far along its way the volume is at `t`, from 0 to 1. */
  const progress = (t: number) => {
    const turns = t / time;
    return mode === "repeat" ? turns % 1 : mode === "pingpong" ? 1 - Math.abs((turns % 2) - 1) : Math.min(turns, 1);
  };
  /** The latest time at or before `t` that the volume went into the emitter, and how many seconds it was in contact then. `enter` is -Infinity if it hasn't yet. */
  const lastHit = (passes: Hit["passes"], t: number) => {
    const period = mode === "once" ? Infinity : mode === "repeat" ? time : 2 * time;
    let enter = -Infinity;
    let contact = 0;
    for (const { enter: a, leave: b } of passes) {
      // Going: from a to b of the time. Coming back, in ping pong, the way through is turned round: from 2 - b to 2 - a.
      for (const [from, to] of mode === "pingpong" ? [[a, b], [2 - b, 2 - a]] : [[a, b]]) {
        const phase = from * time;
        if (t < phase) continue;
        const at = period === Infinity ? phase : phase + period * Math.floor((t - phase) / period);
        if (at > enter) [enter, contact] = [at, (to - from) * time];
      }
    }
    return { enter, contact };
  };

  return {
    endsAt,
    pose(t, out) {
      const s = start + progress(Math.max(t, 0)) * way;
      let piece = pieces[pieces.length - 1];
      for (const p of pieces) {
        if (s <= p.offset + p.length) {
          piece = p;
          break;
        }
      }
      const along = Math.min(Math.max(s - piece.offset, 0), piece.length);
      for (let i = 0; i < 3; i++) {
        out.at[i] = piece.from[i] + piece.direction[i] * along;
        out.direction[i] = piece.direction[i];
      }
    },
    levels(t) {
      for (const id in levels) levels[id].fill(0);
      for (const { passes, slots } of hits) {
        const { enter, contact } = lastHit(passes, t);
        // Not hit yet: left as it is.
        if (enter === -Infinity) continue;
        // The curve plays from the hit, waits at its second point while the volume is in contact, and plays on once it has let go.
        const since = t - enter;
        const played = since - Math.max(0, Math.min(since, contact) - hold);
        const intensity = curveAt(curve, played / duration);
        // Only the colours are scaled. The dimmer channel isn't driven by an effect (kind 3).
        for (const { into, at, kind } of slots) if (kind !== 3) into[at] = Math.round(rgb[kind] * intensity);
      }
      return levels;
    },
  };
}
