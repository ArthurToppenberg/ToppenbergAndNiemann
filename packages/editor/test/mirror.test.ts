// Mirroring across the DJ.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { LIGHT_PIECES } from "@app/fixtures";
import { TRUSS_PIECES } from "@app/truss";
import { TURNS, yawBy, type Placed } from "../src/design";
import { isItsOwnMirror, mirrorOf, samePose, twinOf, withTwins } from "../src/mirror";

const at = (piece: Placed["piece"], position: [number, number, number], quaternion = new THREE.Quaternion(), swing = { tilt: 0, pan: 0, roll: 0 }): Placed => ({
  id: Math.random().toString(36).slice(2),
  piece,
  position: new THREE.Vector3(...position),
  quaternion,
  ...swing,
});

test("mirroring twice gives the piece back", () => {
  for (const piece of [...TRUSS_PIECES, ...LIGHT_PIECES]) {
    for (const turn of TURNS) {
      const p = at(piece, [1200, 300, -400], yawBy(30).multiply(turn), { tilt: 20, pan: 40, roll: 90 });
      assert.ok(samePose(mirrorOf(mirrorOf(p)), p), `${piece.id}`);
    }
  }
});

test("each end of a mirrored piece lands where the mirror of an end of the piece lands", () => {
  for (const piece of TRUSS_PIECES) {
    for (const turn of TURNS) {
      const p = at(piece, [1500, 200, 100], yawBy(15).multiply(turn));
      const image = mirrorOf(p);
      const ends = (q: Placed) => piece.ports.map((port) => new THREE.Vector3(...port.at).applyQuaternion(q.quaternion).add(q.position));
      const wanted = ends(p).map((v) => new THREE.Vector3(-v.x, v.y, v.z));
      for (const end of ends(image)) assert.ok(wanted.some((w) => w.distanceTo(end) < 0.01), `${piece.id}`);
    }
  }
});

test("a piece on the middle line, along it, is its own mirror image", () => {
  const straight = TRUSS_PIECES[0];
  assert.ok(isItsOwnMirror(at(straight, [0, 100, 500])));
  assert.ok(!isItsOwnMirror(at(straight, [300, 100, 500])));
});

test("the twin follows a piece that moves", () => {
  const straight = TRUSS_PIECES[0];
  const a = at(straight, [1000, 0, 0]);
  const b = mirrorOf({ ...a, id: "b" });
  b.id = "b";
  const moved = { ...a, position: new THREE.Vector3(1000, 0, 700) };
  assert.equal(twinOf(a, [a, b])?.id, "b");
  const after = withTwins([a, b], [moved, b]);
  assert.equal(after[1].position.x, -1000);
  assert.equal(after[1].position.z, 700);
});
