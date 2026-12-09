// Mirroring across the DJ: the plane x = 0 through the DJ booth cuts the stage into its two sides. A piece's
// mirror image is the same piece on the other side, turned the mirrored way. Pure maths, no scene.

import * as THREE from "three";
import { isLight, type Piece, type Placed } from "./design";

/** The mirror in the world: left becomes right. */
const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);
/** A corner looks the same swapped about its diagonal, not about its own middle; every other piece is the same left to right. */
const DIAGONAL = new THREE.Matrix4().set(0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

const looksSameAs = (piece: Piece) => (!isLight(piece) && piece.part.kind === "corner" ? DIAGONAL : FLIP);

const opposite = (degrees: number) => (360 - degrees) % 360;

/** The piece on the other side of the DJ, with the same id. */
export function mirrorOf(p: Placed): Placed {
  const turned = new THREE.Matrix4().makeRotationFromQuaternion(p.quaternion);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(FLIP.clone().multiply(turned).multiply(looksSameAs(p.piece))).normalize();
  // A light's swing about the tube stays; the other two turn the other way.
  return { ...p, position: new THREE.Vector3(-p.position.x, p.position.y, p.position.z), quaternion, tilt: p.tilt, pan: opposite(p.pan), roll: opposite(p.roll) };
}

const apart = (a: number, b: number) => Math.abs(a - b) % 360;

/** `a` and `b` are the same piece standing in the same place the same way (id aside). */
export function samePose(a: Placed, b: Placed): boolean {
  return (
    a.piece.id === b.piece.id &&
    a.position.distanceTo(b.position) < 2 &&
    Math.abs(a.quaternion.dot(b.quaternion)) > 0.99999 &&
    [apart(a.tilt, b.tilt), apart(a.pan, b.pan), apart(a.roll, b.roll)].every((d) => d < 1 || d > 359)
  );
}

/** The piece standing where `p` would be mirrored to, not `p` itself. */
export const twinOf = (p: Placed, among: Placed[]) => {
  const image = mirrorOf(p);
  return among.find((t) => t.id !== p.id && samePose(image, t));
};

/** `p` looks the same mirrored, so it is its own mirror image (and has no twin). */
export const isItsOwnMirror = (p: Placed) => samePose(p, mirrorOf(p));

const moved = (a: Placed, b: Placed) => !samePose(a, b) || a.piece.id !== b.piece.id;

/**
 * `after` is `before` with some pieces moved; the twin of each that moved follows, as its mirror image. A twin that
 * moved too is left where it is.
 */
export function withTwins(before: Placed[], after: Placed[]): Placed[] {
  const changed = after.filter((n) => {
    const old = before.find((p) => p.id === n.id);
    return old && moved(old, n);
  });
  const follow = new Map<string, Placed>();
  for (const n of changed) {
    const twin = twinOf(before.find((p) => p.id === n.id)!, before);
    if (twin && !changed.some((c) => c.id === twin.id)) follow.set(twin.id, { ...mirrorOf(n), id: twin.id });
  }
  return after.map((p) => follow.get(p.id) ?? p);
}
