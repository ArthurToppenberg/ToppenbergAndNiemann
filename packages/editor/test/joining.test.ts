// Truss turned off the quarter turns, and the lights on it.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { LIGHT_PIECES, STAIRVILLE, parseLightsData } from "@app/fixtures";
import { CHORD_R, HALF, TRUSS_PIECES } from "@app/truss";
import { TURNS, posed, restoreLights, toData, toLights, yawBy, yawOf, type Placed } from "../src/design";
import { assemblyOf, clampedOn, inTruss, movedWith, ontoEnd, ontoTruss, openEnds } from "../src/joining";

const long = TRUSS_PIECES[0];
const bar = LIGHT_PIECES[0];

const section = (yaw: number, turn: number): Placed => ({
  id: "s",
  piece: long,
  position: new THREE.Vector3(300, 2000, -400),
  quaternion: yawBy(yaw).multiply(TURNS[turn]),
  tilt: 0,
});

/** A light put on `on` by looking straight at it from `from` (in the section's own frame). */
function hang(on: Placed, from: THREE.Vector3, spins: number): Placed {
  const origin = from.clone().applyQuaternion(on.quaternion).add(on.position);
  const at = new THREE.Vector3(200, 40, 40).applyQuaternion(on.quaternion).add(on.position);
  const found = ontoTruss(new THREE.Ray(origin, at.sub(origin).normalize()), on, spins);
  assert.ok(found);
  return { id: "l", piece: bar, position: found.position, quaternion: found.quaternion, tilt: 45 };
}

/** As it comes back after being saved. */
const reloaded = (light: Placed) => restoreLights(parseLightsData(toLights([light]))!, { [bar.id]: 1 }).pieces[0];

test("a light stays on its section at any yaw and turn, through saving and turning", () => {
  for (const yaw of [0, 15, 45, 75]) {
    for (let turn = 0; turn < 24; turn++) {
      const on = section(yaw, turn);
      for (const spins of [0, 1, 2, 3]) {
        const light = hang(on, new THREE.Vector3(200, 3000, 40), spins);
        assert.ok(clampedOn(light, on), `yaw ${yaw}, turn ${turn}, spins ${spins}`);
        assert.equal(yawOf(light.quaternion), yaw);
        const back = reloaded(light);
        assert.ok(clampedOn(back, on), `reloaded: yaw ${yaw}, turn ${turn}, spins ${spins}`);
        assert.equal(back.tilt, 45);
        assert.deepEqual([...movedWith(on, [on, light])], [on, light]);
      }
    }
  }
});

test("a swung light stays at its tube", () => {
  const on = section(45, 5);
  const middle = HALF - CHORD_R;
  for (const spins of [0, 1, 2, 3]) {
    for (const tilt of [0, 15, 90, 195]) {
      const light = { ...hang(on, new THREE.Vector3(200, 3000, 40), spins), tilt };
      const { position, quaternion } = posed(light);
      const tube = new THREE.Vector3(0, 0, -(STAIRVILLE.reach + CHORD_R)).applyQuaternion(quaternion).add(position);
      const local = tube.sub(on.position).applyQuaternion(on.quaternion.clone().invert());
      assert.ok(Math.abs(Math.abs(local.y) - middle) < 3 && Math.abs(Math.abs(local.z) - middle) < 3, `spins ${spins}, tilt ${tilt}`);
      assert.ok(clampedOn(light, on));
    }
  }
});

test("a light swings 210° round its tube, 60° one way and 150° the other, and no further", () => {
  for (const yaw of [0, 45]) {
    for (const turn of [0, 1, 4, 12]) {
      const on = section(yaw, turn);
      for (const spins of [0, 1, 2, 3]) {
        const light = hang(on, new THREE.Vector3(200, 3000, 40), spins);
        const free = Array.from({ length: 24 }, (_, i) => i * 15).filter((tilt) => !inTruss(posed({ ...light, tilt }).position, on));
        const signed = free.map((tilt) => (tilt > 180 ? tilt - 360 : tilt)).sort((a, b) => a - b);
        assert.equal(signed.length, 15, `yaw ${yaw}, turn ${turn}, spins ${spins}: ${signed}`);
        assert.ok(signed.includes(0));
        assert.ok(signed.every((t, i) => i === 0 || t - signed[i - 1] === 15), `one arc: ${signed}`);
        assert.ok(Math.abs(signed[0]) === 60 || Math.abs(signed.at(-1)!) === 60);
      }
    }
  }
});

test("a light on the floor beside a section is not on it", () => {
  const on = section(0, 0);
  const loose = { ...hang(on, new THREE.Vector3(200, 3000, 40), 0), position: new THREE.Vector3(300, 130, 0) };
  assert.equal(clampedOn(loose, on), false);
});

test("a piece joined onto a turned section takes its yaw", () => {
  for (const turn of [0, 1, 4, 12]) {
    const on = section(45, turn);
    for (const end of openEnds([on])) {
      for (const piece of TRUSS_PIECES) {
        for (let by = 0; by < piece.ports.length; by++) {
          const { position, quaternion } = ontoEnd(piece, by, 1, end);
          const added = { id: "a", piece, position, quaternion, tilt: 0 };
          assert.equal(yawOf(quaternion), 45);
          assert.equal(assemblyOf(on, [on, added]).size, 2);
          assert.equal(toData([added]).pieces[0].yaw, 45);
        }
      }
    }
  }
});

test("upright ends that are not lined up don't join", () => {
  // Turn 1 stands a section on end.
  const lower = section(0, 1);
  const upper = { ...section(15, 1), id: "u", position: lower.position.clone().setY(lower.position.y + 2500) };
  assert.equal(assemblyOf(lower, [lower, upper]).size, 1);
});
