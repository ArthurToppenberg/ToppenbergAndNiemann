// The truss editor's save format. Saved universes are codes in this format, so the fixtures (written by the
// codec as it stood in editor-engine.ts) must keep reading and writing the same. If one of these fails,
// fix the code, not the fixture.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { decodeDesign, encodeDesign, type Placed } from "../src/design-code";
import { TRUSS_PIECES } from "../src/pieces";
import fixtures from "./fixtures/design-codes.json";

type Fixture = { piece: string; position: number[]; quaternion: number[] };

const quaternion = (q: number[]) => new THREE.Quaternion(...(q as [number, number, number, number]));

const placed = (p: Fixture, i: number): Placed => ({
  uid: i + 1,
  piece: TRUSS_PIECES.find((t) => t.id === p.piece)!,
  position: new THREE.Vector3(...(p.position as [number, number, number])),
  quaternion: quaternion(p.quaternion),
});

function assertPieces(code: string, expected: Fixture[]) {
  const found = decodeDesign(code);
  assert.deepEqual(
    found.map((p) => ({ piece: p.piece.id, position: p.position.toArray() })),
    expected.map((p) => ({ piece: p.piece, position: p.position })),
  );
  found.forEach((p, i) => {
    // q and -q are the same turn.
    assert.ok(Math.abs(p.quaternion.dot(quaternion(expected[i].quaternion))) > 0.999999, `piece ${i + 1} is turned wrong`);
  });
}

const reencode = (code: string) => encodeDesign(decodeDesign(code).map((p, i) => ({ ...p, uid: i + 1 })));

test("the empty design is the empty code", () => {
  assert.equal(encodeDesign([]), "");
  assert.deepEqual(decodeDesign(""), []);
});

for (const { name, code, pieces } of fixtures.designs) {
  test(`${name}: decodes, encodes and re-encodes to the saved code`, () => {
    assertPieces(code, pieces);
    assert.equal(encodeDesign(pieces.map(placed)), code);
    assert.equal(reencode(code), code);
  });
}

test("inexact positions and turns are written as the nearest millimetre and quarter turn", () => {
  const { input, code, pieces } = fixtures.rounded;
  assert.equal(encodeDesign(input.map(placed)), code);
  assertPieces(code, pieces);
  assert.equal(reencode(code), code);
});

for (const { name, code } of fixtures.unreadable) {
  test(`unreadable, ${name}: no pieces`, () => {
    assert.deepEqual(decodeDesign(code), []);
  });
}

// "Cut off" means the bytes under the scrambling end early; shortening the code string itself makes it
// unreadable (see above). These codes are bytes of the "every kind of piece" design, cut and then scrambled.
const whole = fixtures.designs.find((d) => d.name === "every kind of piece")!.pieces;
for (const { name, code, count } of fixtures.cutOff) {
  test(`cut off, ${name}: the ${count} pieces before it`, () => {
    assertPieces(code, whole.slice(0, count));
  });
}
