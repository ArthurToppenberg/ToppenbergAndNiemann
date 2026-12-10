// The locator's scene: every piece is built, and only the chosen light looks selected.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { TRUSS_PIECES } from "@app/truss";
import { buildStage } from "../src/locator-engine";

const straight = TRUSS_PIECES.find((p) => p.part.kind === "straight")!;
const truss = { pieces: [0, 1, 2].map((i) => ({ id: `t${i}`, type: straight.id, position: [i * 2000, 3000, 0] as [number, number, number], turn: 0, yaw: 0 })) };
const lights = {
  fixtures: [
    { id: "a", type: "stairville", position: [0, 3000, -300] as [number, number, number], turn: 0, yaw: 0, tilt: 0, pan: 0, roll: 0 },
    { id: "b", type: "stairville", position: [4000, 3000, -300] as [number, number, number], turn: 0, yaw: 0, tilt: 90, pan: 0, roll: 0 },
  ],
};

test("builds the whole stage and highlights one light", () => {
  const scene = new THREE.Scene();
  const { models, look } = buildStage(scene, truss, lights, { objects: [] }, "b");
  assert.ok(look);
  assert.ok(look.target.distanceTo(new THREE.Vector3(4000, 3000, -300)) < 600);
  assert.ok(look.position.distanceTo(look.target) > 2000);
  assert.ok(look.position.y > 0);
  const rig = scene.children.find((c) => c.children.length === 5)!;
  assert.ok(rig, "all five pieces are in the scene");
  const yellow = (id: string) => {
    const group = rig.children.find((g) => g.userData.id === id)!;
    const colours = new Set<string>();
    group.traverse((o) => o instanceof THREE.Mesh && colours.add((o.material as THREE.MeshStandardMaterial).color.getHexString()));
    return colours.size === 1 && colours.has("f5c242");
  };
  assert.ok(yellow("b"));
  assert.ok(!yellow("a") && !yellow("t0"));
  models.dispose();
});

test("an unknown id builds the stage with nothing highlighted", () => {
  const { models, look } = buildStage(new THREE.Scene(), truss, lights, { objects: [] }, "nope");
  assert.equal(look, null);
  models.dispose();
});

test("an id of a truss piece is not a light", () => {
  const { models, look } = buildStage(new THREE.Scene(), truss, lights, { objects: [] }, "t0");
  assert.equal(look, null);
  models.dispose();
});
