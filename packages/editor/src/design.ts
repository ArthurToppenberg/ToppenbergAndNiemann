// The pieces as the editor holds them, truss and lights alike, and to and from what is saved (`TrussData`
// in @app/truss, `LightsData` in @app/fixtures).

import * as THREE from "three";
import { LIGHT_PIECES, STAIRVILLE, type LightPiece, type LightsData, type PlacedLight, type Swing } from "@app/fixtures";
import { OBJECT_PIECES, type ObjectPiece, type ObjectsData } from "@app/objects";
import { CHORD_R, TRUSS_PIECES, type PlacedPiece, type TrussData, type TrussPiece } from "@app/truss";

export type Piece = TrussPiece | LightPiece | ObjectPiece;
export const PIECES: Piece[] = [...TRUSS_PIECES, ...LIGHT_PIECES, ...OBJECT_PIECES];
export const isLight = (piece: Piece): piece is LightPiece => "light" in piece;
export const isObject = (piece: Piece): piece is ObjectPiece => "object" in piece;
/** Truss: neither a light nor an object. */
export const isTruss = (piece: Piece): piece is TrussPiece => !isLight(piece) && !isObject(piece);

/** How deep an emitter's box is, in mm: the LEDs it holds stand inside it. */
export const EMITTER_DEPTH = 16;

/** `tilt`, `pan` and `roll` are how far a light is swung on its clamp, in degrees (see `posed`); all 0 for truss. */
export type Placed = { id: string; piece: Piece; position: THREE.Vector3; quaternion: THREE.Quaternion } & Swing;

export const quarter = (axis: THREE.Vector3, turns: number) => new THREE.Quaternion().setFromAxisAngle(axis, (turns * Math.PI) / 2);
export const X = new THREE.Vector3(1, 0, 0);
export const Y = new THREE.Vector3(0, 1, 0);
export const Z = new THREE.Vector3(0, 0, 1);

/** The 24 ways to turn a piece in quarter turns. A saved piece is a place in this list: don't reorder it. */
export const TURNS: THREE.Quaternion[] = [];
for (const x of [0, 1, 2, 3]) {
  for (const y of [0, 1, 2, 3]) {
    for (const z of [0, 1, 2, 3]) {
      const q = quarter(X, x).multiply(quarter(Y, y)).multiply(quarter(Z, z));
      if (!TURNS.some((t) => Math.abs(t.dot(q)) > 0.99)) TURNS.push(q);
    }
  }
}

/** The place in `TURNS` of the turn nearest to `q`. */
export const turnOf = (q: THREE.Quaternion) => TURNS.reduce((best, t, i) => (Math.abs(t.dot(q)) > Math.abs(TURNS[best].dot(q)) ? i : best), 0);

/** A turn of `degrees` about the vertical. */
export const yawBy = (degrees: number) => new THREE.Quaternion().setFromAxisAngle(Y, THREE.MathUtils.degToRad(degrees));

/** How far `q` is turned on from a quarter turn about the vertical, in whole degrees from 0 to 89. */
export function yawOf(q: THREE.Quaternion): number {
  // Turned that way, at least two of its own axes still lie flat: how far one of them is off the room's.
  const flat = [X, Y, Z].map((axis) => axis.clone().applyQuaternion(q)).find((v) => Math.abs(v.y) < 0.5)!;
  return (Math.round(THREE.MathUtils.radToDeg(Math.atan2(-flat.z, flat.x))) + 360) % 90;
}

/** `q` without its yaw: the quarter turns it is built on. */
export const squared = (q: THREE.Quaternion) => yawBy(-yawOf(q)).multiply(q);

/** From a clamped light's middle straight back to the middle of its tube. */
const TO_TUBE = STAIRVILLE.reach + CHORD_R;

const radians = THREE.MathUtils.degToRad;
const swingEuler = ({ tilt, pan, roll }: Swing) => new THREE.Euler(radians(tilt), radians(pan), radians(roll), "XYZ");

/** `swing` as a turn of the light about the middle of the tube behind it, in the light's own frame. */
export const swingQuaternion = (swing: Swing) => new THREE.Quaternion().setFromEuler(swingEuler(swing));

/** The swing that is `q`, in whole degrees from 0 to 359. */
export function swingOf(q: THREE.Quaternion): Swing {
  const { x, y, z } = new THREE.Euler().setFromQuaternion(q, "XYZ");
  const [tilt, pan, roll] = [x, y, z].map((a) => (Math.round(THREE.MathUtils.radToDeg(a)) + 360) % 360);
  return { tilt, pan, roll };
}

/**
 * Where a piece really is: at `position` and `quaternion`, a light then swung on the tube behind it. Only its
 * `tilt` swings it round the tube; `pan` and `roll` turn it on the spot, about its own middle.
 */
export function posed({ position, quaternion, ...swing }: Placed) {
  const tilted = quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, radians(swing.tilt)));
  const back = new THREE.Vector3(0, 0, -TO_TUBE);
  const tube = back.clone().applyQuaternion(quaternion).add(position);
  return { position: tube.sub(back.applyQuaternion(tilted)), quaternion: quaternion.clone().multiply(swingQuaternion(swing)) };
}

/** For a piece being placed. */
export const newId = () => Math.random().toString(36).slice(2, 10);

const saved = (p: Placed): PlacedPiece => {
  const [x, y, z] = p.position.toArray().map(Math.round);
  return { id: p.id, type: p.piece.id, position: [x, y, z], turn: turnOf(squared(p.quaternion)), yaw: yawOf(p.quaternion) };
};

export const toData = (pieces: Placed[]): TrussData => ({ pieces: pieces.filter((p) => isTruss(p.piece)).map(saved) });
export const toObjects = (pieces: Placed[]): ObjectsData => ({ objects: pieces.filter((p) => isObject(p.piece)).map(saved) });
export const toLights = (pieces: Placed[]): LightsData => ({
  fixtures: pieces.filter((p) => isLight(p.piece)).map((p) => ({ ...saved(p), tilt: p.tilt, pan: p.pan, roll: p.roll })),
});

/** How many more of a piece there are to build with: `stock` is how many there are, by piece id. */
export const stockLeft = (stock: Record<string, number>, pieces: Placed[], piece: Piece) =>
  (stock[piece.id] ?? 0) - pieces.filter((p) => p.piece.id === piece.id).length;

/**
 * The saved pieces to start with, no more of any than the stock holds. `complete` is false if that is not
 * all that was saved: unreadable, an unknown piece, or more pieces than there are.
 */
function restore(list: (PlacedPiece & Partial<PlacedLight>)[] | undefined, types: Piece[], stock: Record<string, number>) {
  const saved = Array.isArray(list) ? list : null;
  const pieces: Placed[] = [];
  for (const p of saved ?? []) {
    const piece = types.find((t) => t.id === p.type);
    const turn = TURNS[p.turn];
    if (!piece || !turn || !Number.isInteger(p.yaw) || stockLeft(stock, pieces, piece) <= 0) continue;
    const quaternion = yawBy(p.yaw).multiply(turn);
    pieces.push({ id: p.id, piece, position: new THREE.Vector3(...p.position), quaternion, tilt: p.tilt ?? 0, pan: p.pan ?? 0, roll: p.roll ?? 0 });
  }
  return { pieces, complete: saved !== null && pieces.length === saved.length };
}

export const restoreDesign = (data: TrussData, stock: Record<string, number>) => restore(data?.pieces, TRUSS_PIECES, stock);
export const restoreLights = (data: LightsData, stock: Record<string, number>) => restore(data?.fixtures, LIGHT_PIECES, stock);
export const restoreObjects = (data: ObjectsData, stock: Record<string, number>) => restore(data?.objects, OBJECT_PIECES, stock);

/** Every saved piece, truss, lights and objects, as placed pieces. Nothing is left out for lack of stock. */
export function restoreAll(truss: TrussData, lights: LightsData, objects: ObjectsData): Placed[] {
  const stock = Object.fromEntries(PIECES.map((p) => [p.id, Number.POSITIVE_INFINITY]));
  return [...restoreDesign(truss, stock).pieces, ...restoreLights(lights, stock).pieces, ...restoreObjects(objects, stock).pieces];
}
