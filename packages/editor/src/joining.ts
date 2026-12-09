// How the placed pieces fit together: their ends, which are joined, and where a piece goes to join,
// to come loose or to click on while dragged, where a light clamps onto one and which lights are on it.
// Pieces joined to each other share a yaw, so the quarter-turn sums are done without it and it is put back
// after. Plain geometry on the pieces; nothing is drawn here.

import * as THREE from "three";
import { STAIRVILLE } from "@app/fixtures";
import { CHORD_R, HALF } from "@app/truss";
import { TURNS, X, Y, Z, isLight, quarter, squared, turnOf, yawBy, yawOf, type Piece, type Placed } from "./design";

/** A dragged piece moves in these steps (mm), and clicks onto an end it passes this close to. */
const DRAG_STEP = 50;
const DRAG_SNAP = 120;
/** How far (mm) a detached piece moves aside. Beyond DRAG_SNAP, so a drag doesn't click it straight back. */
const DETACH_STEP = 300;

export type End = { position: THREE.Vector3; dir: THREE.Vector3; yaw: number };

export const vec = (v: readonly [number, number, number]) => new THREE.Vector3(...v);

/** How to turn a piece so its end pointing `from` points `to`. */
function aim(from: THREE.Vector3, to: THREE.Vector3): THREE.Quaternion {
  // Of the ways that do, the most upright, so a piece keeps its natural way up.
  const score = (q: THREE.Quaternion) => Y.clone().applyQuaternion(q).y * 10 + Z.clone().applyQuaternion(q).z;
  return TURNS.filter((q) => from.clone().applyQuaternion(q).dot(to) > 0.99).sort((a, b) => score(b) - score(a))[0].clone();
}

/**
 * For each of a piece's ends, the first end it is interchangeable with. The quarter turns that map the
 * piece's ends onto themselves leave it looking the same, so ends they carry onto each other are alike.
 */
function sameEnds(piece: Piece): number[] {
  const ports = piece.ports.map((p) => ({ at: vec(p.at), dir: vec(p.dir) }));
  const find = (at: THREE.Vector3, dir: THREE.Vector3) => ports.findIndex((p) => p.at.distanceTo(at) < 1 && p.dir.dot(dir) > 0.99);
  const same = ports.map((_, i) => i);
  for (const q of TURNS) {
    const to = ports.map((p) => find(p.at.clone().applyQuaternion(q), p.dir.clone().applyQuaternion(q)));
    if (!to.includes(-1)) to.forEach((j, i) => (same[i] = Math.min(same[i], j)));
  }
  return same;
}

/** The ends a piece joined by end `by` could be joined by instead: one of each kind but the joined one's. */
export function otherEnds(piece: Piece, by: number): number[] {
  const same = sameEnds(piece);
  return same.flatMap((s, i) => (s === i && s !== same[by] ? [i] : []));
}

const endsOf = (p: Placed): End[] =>
  p.piece.ports.map((port) => ({
    position: vec(port.at).applyQuaternion(p.quaternion).add(p.position),
    dir: vec(port.dir).applyQuaternion(p.quaternion),
    yaw: yawOf(p.quaternion),
  }));

/** Two ends are joined when they meet face to face, their square profiles lined up. */
const joins = (a: End, b: End) => a.position.distanceTo(b.position) < 5 && a.dir.dot(b.dir) < -0.9 && a.yaw === b.yaw;

export const openEnds = (among: Placed[]): End[] => {
  const all = among.flatMap(endsOf);
  return all.filter(
    (a) =>
      // An end facing down into the floor has no room for anything.
      !(a.position.y < 5 && a.dir.y < -0.9) && !all.some((b) => joins(a, b)),
  );
};

/** The piece and everything joined to it, directly or through other pieces. */
export const assemblyOf = (first: Placed, pieces: Placed[]): Set<Placed> => {
  const found = new Set([first]);
  // A set also visits what is added to it while looping.
  for (const piece of found) {
    const ends = endsOf(piece);
    for (const other of pieces) {
      if (!found.has(other) && endsOf(other).some((b) => ends.some((a) => joins(a, b)))) found.add(other);
    }
  }
  return found;
};

/** Where `piece` goes when its end number `by` is joined onto the open end `to`, spun `spins` quarter turns. */
export function ontoEnd(piece: Piece, by: number, spins: number, to: End) {
  const port = piece.ports[by];
  const yaw = yawBy(to.yaw);
  const square = to.dir.clone().negate().applyQuaternion(yaw.clone().invert()).round();
  const quaternion = yaw.clone().multiply(quarter(square, spins % 4).multiply(aim(vec(port.dir), square)));
  const axis = square.applyQuaternion(yaw);
  const position = to.position.clone().sub(vec(port.at).applyQuaternion(quaternion));
  return { position, quaternion, joint: { at: to.position, axis } };
}

/**
 * Where a light goes when it clamps onto the straight section `on`, at the side the line of sight `ray`
 * hits: along the section, onto the chord nearest there, its brackets reaching in and its LEDs facing out.
 * `spins` quarter turns take it round the section to its other sides. Null for any other piece, and at the
 * section's ends.
 */
export function ontoTruss(ray: THREE.Ray, on: Placed, spins: number) {
  if (on.piece.part.kind !== "straight") return null;
  // In the section's own frame it runs along x, its middle in the origin.
  const turn = on.quaternion.clone().invert();
  const local = new THREE.Ray(ray.origin.clone().sub(on.position).applyQuaternion(turn), ray.direction.clone().applyQuaternion(turn));
  const half = on.piece.part.w / 2;
  const hit = local.intersectBox(new THREE.Box3(new THREE.Vector3(-half, -HALF, -HALF), new THREE.Vector3(half, HALF, HALF)), new THREE.Vector3());
  if (!hit) return null;
  const face = (["y", "z"] as const).find((k) => Math.abs(Math.abs(hit[k]) - HALF) < 0.5);
  if (!face) return null;
  const across = face === "y" ? "z" : "y";
  const out = new THREE.Vector3();
  out[face] = Math.sign(hit[face]);
  const from = out.clone().multiplyScalar(HALF + STAIRVILLE.reach);
  from[across] = (Math.sign(hit[across]) || 1) * (HALF - CHORD_R);
  const spin = quarter(X, spins % 4);
  const along = new THREE.Vector3(Math.round(hit.x / DRAG_STEP) * DRAG_STEP, 0, 0);
  // The section's directions in the room, before its yaw.
  const yaw = yawBy(yawOf(on.quaternion));
  const upright = squared(on.quaternion);
  const world = (v: THREE.Vector3) => v.applyQuaternion(upright).round();

  const facing = world(out.applyQuaternion(spin));
  const run = world(X.clone());
  // Which way along the section it lies: upwards, or else to the right as seen from in front of it.
  const right = Y.clone().cross(facing);
  const score = (v: THREE.Vector3) => v.y * 100 + v.dot(right) * 10 + v.x + v.z / 10;
  if (score(run.clone().negate()) > score(run)) run.negate();
  const quaternion = TURNS[turnOf(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(run, facing.clone().cross(run), facing)))].clone();

  const centre = world(along).applyQuaternion(yaw).add(on.position);
  const position = world(from.applyQuaternion(spin)).applyQuaternion(yaw).add(centre);
  return { position, quaternion: yaw.clone().multiply(quaternion), joint: { at: centre, axis: run.applyQuaternion(yaw) } };
}

/** Whether `light` hangs on the straight section `on`, as `ontoTruss` puts it there or slid along it. */
export function clampedOn(light: Placed, on: Placed): boolean {
  if (!isLight(light.piece) || on.piece.part.kind !== "straight") return false;
  const turn = on.quaternion.clone().invert();
  const at = light.position.clone().sub(on.position).applyQuaternion(turn);
  const facing = Z.clone().applyQuaternion(light.quaternion).applyQuaternion(turn);
  const along = X.clone().applyQuaternion(light.quaternion).applyQuaternion(turn);
  const near = (a: number, b: number) => Math.abs(a - b) < 5;
  return (
    Math.abs(along.x) > 0.99 &&
    Math.abs(at.x) < on.piece.part.w / 2 + 5 &&
    (["y", "z"] as const).some(
      (face) =>
        facing[face] * Math.sign(at[face]) > 0.99 &&
        near(Math.abs(at[face]), HALF + STAIRVILLE.reach) &&
        near(Math.abs(at[face === "y" ? "z" : "y"]), HALF - CHORD_R),
    )
  );
}

/** Whether a light whose middle is at `at` is in the straight section `on`: nearer its middle line than the tube's outside, and the light's own size. */
export function inTruss(at: THREE.Vector3, on: Placed): boolean {
  const local = at.clone().sub(on.position).applyQuaternion(on.quaternion.clone().invert());
  const clear = HALF + Math.hypot(STAIRVILLE.height, STAIRVILLE.depth) / 2;
  return Math.abs(local.y) < clear && Math.abs(local.z) < clear;
}

/** What moves when `chosen` does: everything joined to it, and the lights on any of that. */
export function movedWith(chosen: Placed, pieces: Placed[]): Set<Placed> {
  const joined = [...assemblyOf(chosen, pieces)];
  return new Set([...joined, ...pieces.filter((light) => joined.some((on) => clampedOn(light, on)))]);
}

/**
 * `chosen`, moved sideways until it is joined to nothing. It must be joined to something: its caller
 * checks that.
 */
export function detached(chosen: Placed, pieces: Placed[]): Placed {
  const others = pieces.filter((p) => p !== chosen);
  const theirs = others.flatMap(endsOf);
  // The ways the ends it is held by point, before its yaw.
  const yaw = yawBy(yawOf(chosen.quaternion));
  const unyaw = yaw.clone().invert();
  const held = endsOf(chosen)
    .filter((a) => theirs.some((b) => joins(a, b)))
    .map((end) => end.dir.applyQuaternion(unyaw));
  // Sideways, so it stays at its height: away from the ends it is held by...
  const away = held.reduce((sum, dir) => sum.sub(dir), new THREE.Vector3()).setY(0).round();
  if (Math.abs(away.x) > Math.abs(away.z)) away.set(Math.sign(away.x), 0, 0);
  else away.set(0, 0, Math.sign(away.z));
  // ...or, when those pull evenly or only up and down, across them.
  if (away.lengthSq() === 0) away.copy(held.some((dir) => Math.abs(dir.z) > 0.9) ? X : Z);
  away.applyQuaternion(yaw);
  // The other way, or further, if that would only join it to something else.
  for (let distance = DETACH_STEP; ; distance += DETACH_STEP) {
    for (const sign of [1, -1]) {
      const moved = { ...chosen, position: chosen.position.clone().addScaledVector(away, sign * distance) };
      if (!endsOf(moved).some((a) => theirs.some((b) => joins(a, b)))) return moved;
    }
  }
}

/**
 * How far along axis `k` a drag of `raw` mm moves: in whole steps, or onto an end of `others` that one of
 * `mine` can join, if moving along this axis alone gets it there.
 */
export function dragDistance(k: "x" | "y" | "z", raw: number, mine: End[], others: End[]): number {
  let delta = Math.round(raw / DRAG_STEP) * DRAG_STEP;
  let nearest = DRAG_SNAP;
  for (const own of mine) {
    for (const other of others) {
      const gap = other.position.clone().sub(own.position);
      gap[k] -= raw;
      const along = gap[k];
      gap[k] = 0;
      if (own.dir.dot(other.dir) < -0.9 && own.yaw === other.yaw && gap.length() < 5 && Math.abs(along) < nearest) {
        nearest = Math.abs(along);
        delta = raw + along;
      }
    }
  }
  return delta;
}
