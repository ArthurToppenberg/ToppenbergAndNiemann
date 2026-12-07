// The truss editor's save format: placed pieces to a short code and back. Saved universes depend on it
// byte for byte, including the order of TRUSS_PIECES (@app/truss) and of TURNS; see ../test.

import * as THREE from "three";
import { TRUSS_PIECES, type TrussPiece } from "@app/truss";

export type Placed = { uid: number; piece: TrussPiece; position: THREE.Vector3; quaternion: THREE.Quaternion };

export const quarter = (axis: THREE.Vector3, turns: number) => new THREE.Quaternion().setFromAxisAngle(axis, (turns * Math.PI) / 2);
export const X = new THREE.Vector3(1, 0, 0);
export const Y = new THREE.Vector3(0, 1, 0);
export const Z = new THREE.Vector3(0, 0, 1);

/** The 24 ways to turn a piece in quarter turns. */
export const TURNS: THREE.Quaternion[] = [];
for (const x of [0, 1, 2, 3]) {
  for (const y of [0, 1, 2, 3]) {
    for (const z of [0, 1, 2, 3]) {
      const q = quarter(X, x).multiply(quarter(Y, y)).multiply(quarter(Z, z));
      if (!TURNS.some((t) => Math.abs(t.dot(q)) > 0.99)) TURNS.push(q);
    }
  }
}

/** The code's first byte, so a design saved today can still be read if the format changes. */
const DESIGN_VERSION = 2;

/**
 * Mixes bytes with a pseudo-random stream that each byte feeds into the next, forwards and then
 * backwards: a change anywhere changes the whole code, so even near-identical builds look unrelated.
 * `unscramble` undoes it.
 */
/** The stream's next state: the byte before is folded in, so once two codes differ they never fall back in step. */
const step = (state: number, prev: number) => (Math.imul(state ^ prev, 1103515245) + 12345) >>> 0;

function scramble(bytes: number[]): number[] {
  const out = [...bytes];
  for (const pass of [1, 2]) {
    let state = 0x5eed * pass;
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      state = step(state, prev);
      out[i] ^= state >>> 24;
      prev = out[i];
    }
    out.reverse();
  }
  return out;
}

function unscramble(bytes: number[]): number[] {
  const out = [...bytes];
  for (const pass of [2, 1]) {
    out.reverse();
    let state = 0x5eed * pass;
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      state = step(state, prev);
      const mixed = out[i];
      out[i] ^= state >>> 24;
      prev = mixed;
    }
  }
  return out;
}

/**
 * The pieces as a short URL-safe code that looks like a random string. Underneath: a version byte, then
 * per piece one byte for which piece and which of the 24 quarter turns it stands in, and its position in
 * whole mm as three zigzag varints. Scrambled, then base64url.
 */
export function encodeDesign(pieces: Placed[]): string {
  if (!pieces.length) return "";
  const turnOf = (q: THREE.Quaternion) => TURNS.reduce((best, t, i) => (Math.abs(t.dot(q)) > Math.abs(TURNS[best].dot(q)) ? i : best), 0);
  const bytes = [DESIGN_VERSION];
  for (const p of pieces) {
    bytes.push(TRUSS_PIECES.indexOf(p.piece) * TURNS.length + turnOf(p.quaternion));
    for (const n of p.position.toArray().map(Math.round)) {
      let z = n < 0 ? -2 * n - 1 : 2 * n;
      for (; z >= 128; z = Math.floor(z / 128)) bytes.push((z % 128) | 128);
      bytes.push(z);
    }
  }
  return btoa(String.fromCharCode(...scramble(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The pieces in a code `encodeDesign` wrote. A code it can't read gives none; a cut-off one, those before the cut. */
export function decodeDesign(code: string): Omit<Placed, "uid">[] {
  let bytes: number[];
  try {
    bytes = unscramble([...atob(code.replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0)));
  } catch {
    return [];
  }
  if (bytes[0] !== DESIGN_VERSION) return [];
  let i = 1;
  const varint = () => {
    let z = 0;
    for (let scale = 1; i < bytes.length; scale *= 128) {
      const b = bytes[i++];
      z += (b & 127) * scale;
      if (b < 128) return z % 2 ? -(z + 1) / 2 : z / 2;
    }
    return null;
  };
  const found: Omit<Placed, "uid">[] = [];
  while (i < bytes.length) {
    const kind = bytes[i++];
    const piece = TRUSS_PIECES[Math.floor(kind / TURNS.length)];
    const [x, y, z] = [varint(), varint(), varint()];
    if (!piece || x === null || y === null || z === null) break;
    found.push({ piece, position: new THREE.Vector3(x, y, z), quaternion: TURNS[kind % TURNS.length].clone() });
  }
  return found;
}

/** How many more of a piece there are to build with: `stock` is how many there are, by piece name. */
export const stockLeft = (stock: Record<string, number>, pieces: Placed[], piece: TrussPiece) =>
  (stock[piece.name] ?? 0) - pieces.filter((p) => p.piece === piece).length;

/**
 * The pieces of a code to start building with, no more of any than the stock holds. `complete` is false if
 * that is not all the code says: unreadable, or more pieces than there are.
 */
export function restoreDesign(code: string, stock: Record<string, number>) {
  const pieces: Placed[] = [];
  for (const p of decodeDesign(code)) {
    if (stockLeft(stock, pieces, p.piece) > 0) pieces.push({ ...p, uid: pieces.length + 1 });
  }
  return { pieces, complete: encodeDesign(pieces) === code };
}
