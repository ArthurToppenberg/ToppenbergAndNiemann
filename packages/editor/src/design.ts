// The pieces as the editor holds them, truss and lights alike, and to and from what is saved (`TrussData`
// in @app/truss, `LightsData` in @app/lights).

import * as THREE from "three";
import { LIGHT_PIECES, type LightPiece, type LightsData } from "@app/lights";
import { TRUSS_PIECES, type PlacedPiece, type TrussData, type TrussPiece } from "@app/truss";

export type Piece = TrussPiece | LightPiece;
export const PIECES: Piece[] = [...TRUSS_PIECES, ...LIGHT_PIECES];
export const isLight = (piece: Piece): piece is LightPiece => "light" in piece;

export type Placed = { id: string; piece: Piece; position: THREE.Vector3; quaternion: THREE.Quaternion };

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

/** For a piece being placed. */
export const newId = () => Math.random().toString(36).slice(2, 10);

const saved = (pieces: Placed[]): PlacedPiece[] =>
  pieces.map((p) => {
    const [x, y, z] = p.position.toArray().map(Math.round);
    return { id: p.id, type: p.piece.id, position: [x, y, z], turn: turnOf(p.quaternion) };
  });

export const toData = (pieces: Placed[]): TrussData => ({ pieces: saved(pieces.filter((p) => !isLight(p.piece))) });
export const toLights = (pieces: Placed[]): LightsData => ({ fixtures: saved(pieces.filter((p) => isLight(p.piece))) });

/** How many more of a piece there are to build with: `stock` is how many there are, by piece id. */
export const stockLeft = (stock: Record<string, number>, pieces: Placed[], piece: Piece) =>
  (stock[piece.id] ?? 0) - pieces.filter((p) => p.piece.id === piece.id).length;

/**
 * The saved pieces to start with, no more of any than the stock holds. `complete` is false if that is not
 * all that was saved: unreadable, an unknown piece, or more pieces than there are.
 */
function restore(list: PlacedPiece[] | undefined, types: Piece[], stock: Record<string, number>) {
  const saved = Array.isArray(list) ? list : null;
  const pieces: Placed[] = [];
  for (const p of saved ?? []) {
    const piece = types.find((t) => t.id === p.type);
    const turn = TURNS[p.turn];
    if (!piece || !turn || stockLeft(stock, pieces, piece) <= 0) continue;
    pieces.push({ id: p.id, piece, position: new THREE.Vector3(...p.position), quaternion: turn.clone() });
  }
  return { pieces, complete: saved !== null && pieces.length === saved.length };
}

export const restoreDesign = (data: TrussData, stock: Record<string, number>) => restore(data?.pieces, TRUSS_PIECES, stock);
export const restoreLights = (data: LightsData, stock: Record<string, number>) => restore(data?.fixtures, LIGHT_PIECES, stock);
