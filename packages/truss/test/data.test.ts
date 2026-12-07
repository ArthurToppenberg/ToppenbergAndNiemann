// What a universe saves of its truss.

import assert from "node:assert/strict";
import { test } from "node:test";
import { TRUSS_PIECES, TRUSS_STOCK, parseTrussData } from "@app/truss";

const piece = { id: "k3f9", type: "straight-2500", position: [0, 145, -300], turn: 23, yaw: 45 };

test("the same truss gives the same JSON, whatever order its keys come in", () => {
  const reordered = { pieces: [{ yaw: 45, turn: 23, position: [0, 145, -300], type: "straight-2500", id: "k3f9", extra: true }] };
  assert.equal(JSON.stringify(parseTrussData(reordered)), JSON.stringify({ pieces: [piece] }));
});

for (const [name, wrong] of Object.entries({
  "an unknown type": { ...piece, type: "straight-1" },
  "a turn past the 24": { ...piece, turn: 24 },
  "a yaw of a quarter turn": { ...piece, yaw: 90 },
  "no yaw": { ...piece, yaw: undefined },
  "half a millimetre": { ...piece, position: [0.5, 0, 0] },
  "two coordinates": { ...piece, position: [0, 0] },
  "no id": { ...piece, id: undefined },
})) {
  test(`refused: ${name}`, () => assert.equal(parseTrussData({ pieces: [wrong] }), null));
}

test("refused: two pieces with one id", () => assert.equal(parseTrussData({ pieces: [piece, piece] }), null));

test("there is a stock for every piece, and only for pieces", () => {
  assert.deepEqual(Object.keys(TRUSS_STOCK).sort(), TRUSS_PIECES.map((p) => p.id).sort());
});
