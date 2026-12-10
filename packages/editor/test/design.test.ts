// To and from what is saved.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { parseLightsData } from "@app/fixtures";
import { DJ_BOOTH_ID, NEW_UNIVERSE_OBJECTS, OBJECT_PIECES, OBJECT_STOCK, parseObjectsData, type ObjectsData } from "@app/objects";
import { TRUSS_PIECES, TRUSS_STOCK, parseTrussData, type TrussData } from "@app/truss";
import { TURNS, X, Y, restoreDesign, restoreObjects, swingOf, swingQuaternion, toData, toObjects } from "../src/design";

// Where each turn takes the x and y axes. A saved piece is a place in this list, so if this fails, fix
// TURNS, not the list.
const SAVED_TURNS = [
  [[1,0,0],[0,1,0]],
  [[0,1,0],[-1,0,0]],
  [[-1,0,0],[0,-1,0]],
  [[0,-1,0],[1,0,0]],
  [[0,0,-1],[0,1,0]],
  [[0,1,0],[0,0,1]],
  [[0,0,1],[0,-1,0]],
  [[0,-1,0],[0,0,-1]],
  [[-1,0,0],[0,1,0]],
  [[0,1,0],[1,0,0]],
  [[1,0,0],[0,-1,0]],
  [[0,-1,0],[-1,0,0]],
  [[0,0,1],[0,1,0]],
  [[0,1,0],[0,0,-1]],
  [[0,0,-1],[0,-1,0]],
  [[0,-1,0],[0,0,1]],
  [[1,0,0],[0,0,1]],
  [[0,0,1],[-1,0,0]],
  [[-1,0,0],[0,0,-1]],
  [[0,0,-1],[1,0,0]],
  [[-1,0,0],[0,0,1]],
  [[0,0,1],[1,0,0]],
  [[1,0,0],[0,0,-1]],
  [[0,0,-1],[-1,0,0]],
];

test("the saved turns have not moved", () => {
  const found = TURNS.map((q) => [X, Y].map((axis) => axis.clone().applyQuaternion(q).toArray().map((n) => Math.round(n) + 0)));
  assert.deepEqual(found, SAVED_TURNS);
});

test("every piece in every turn survives being saved and restored", () => {
  const data: TrussData = {
    pieces: TRUSS_PIECES.flatMap((piece, i) =>
      TURNS.map((_, turn) => ({ id: `p${i}t${turn}`, type: piece.id, position: [i * 100, 145, -turn] as [number, number, number], turn, yaw: (turn % 6) * 15 })),
    ),
  };
  const plenty = Object.fromEntries(TRUSS_PIECES.map((p) => [p.id, TURNS.length]));
  const { pieces, complete } = restoreDesign(data, plenty);
  assert.ok(complete);
  assert.deepEqual(parseTrussData(toData(pieces)), data);
});

test("a turn that has drifted is saved as the nearest quarter turn, a position as whole mm", () => {
  const drifted = TURNS[5].clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, 0.001));
  const placed = { id: "a", piece: TRUSS_PIECES[0], position: new THREE.Vector3(0.4, 144.6, -0.2), quaternion: drifted, tilt: 0, pan: 0, roll: 0 };
  assert.equal(JSON.stringify(toData([placed])), '{"pieces":[{"id":"a","type":"straight-2500","position":[0,145,0],"turn":5,"yaw":0}]}');
});

test("more pieces than the stock holds: the extras are left out", () => {
  const tee = { type: "tee", position: [0, 0, 0] as [number, number, number], turn: 0, yaw: 0 };
  const { pieces, complete } = restoreDesign({ pieces: [{ ...tee, id: "a" }, { ...tee, id: "b" }] }, TRUSS_STOCK);
  assert.deepEqual(pieces.map((p) => p.id), ["a"]);
  assert.equal(complete, false);
});

test("a swing in all three ways is saved in whole degrees and comes back the same", () => {
  for (const swing of [{ tilt: 0, pan: 0, roll: 0 }, { tilt: 45, pan: 30, roll: 285 }, { tilt: 90, pan: 90, roll: 0 }, { tilt: 270, pan: 345, roll: 15 }]) {
    const back = swingOf(swingQuaternion(swing));
    assert.ok(swingQuaternion(back).angleTo(swingQuaternion(swing)) < 0.02, JSON.stringify(swing));
  }
});

test("a light saved with only its tilt is not swung the other ways", () => {
  const light = { id: "a", type: "stairville", position: [0, 0, 0], turn: 0, yaw: 0, tilt: 90 };
  assert.deepEqual(parseLightsData({ fixtures: [light] })?.fixtures[0], { ...light, pan: 0, roll: 0 });
  assert.equal(parseLightsData({ fixtures: [{ ...light, pan: 360 }] }), null);
});

test("objects are saved as objects, never as truss, and restore as they were saved", () => {
  const data: ObjectsData = { objects: OBJECT_PIECES.map((piece, i) => ({ id: `o${i}`, type: piece.id, position: [i * 1500, 0, -300] as [number, number, number], turn: 0, yaw: 30 })) };
  const stock = { ...OBJECT_STOCK };
  const { pieces, complete } = restoreObjects(data, stock);
  assert.ok(complete);
  assert.deepEqual(parseObjectsData(toObjects(pieces)), data);
  assert.deepEqual(toData(pieces), { pieces: [] });
  assert.equal(parseTrussData({ pieces: data.objects }), null);
  assert.equal(parseObjectsData({ objects: [{ ...data.objects[0], type: "straight-2500" }] }), null);
});

test("a new universe starts with the DJ booth in the middle", () => {
  const { pieces, complete } = restoreObjects(NEW_UNIVERSE_OBJECTS, OBJECT_STOCK);
  assert.ok(complete);
  assert.deepEqual(parseObjectsData(NEW_UNIVERSE_OBJECTS), NEW_UNIVERSE_OBJECTS);
  assert.equal(pieces[0].piece.id, DJ_BOOTH_ID);
  assert.deepEqual(pieces[0].position.toArray(), [0, 0, 0]);
});
