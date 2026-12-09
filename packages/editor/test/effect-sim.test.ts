// What an effect does as a function of time: every emitter the volume goes through is lit, whatever the frames.

import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureById, type LightsData } from "@app/fixtures";
import { HOLD, buildEffectSim, type EffectSpec, type Pose } from "../src/effect-sim";

// One Stairville bar lying along x, its eight emitters from x = -462 to 462, hanging at 3 m.
const lights: LightsData = { fixtures: [{ id: "bar", type: "stairville", position: [0, 3000, 0], turn: 0, yaw: 0, tilt: 0, pan: 0, roll: 0 }] };
const truss = { pieces: [] };
const emitters = fixtureById("stairville")!.profile.emitters;
const base: EffectSpec = { points: [[-5000, 3000, 0], [5000, 3000, 0]], time: 2, mode: "once", color: "#ff8000", fade: 0.5, trim: true };

/** Which emitters show something at `t`, by the red channel of each (the first channel of its three). */
const lit = (levels: Record<string, number[]>) => emitters.map((_, i) => levels.bar[i * 3] > 0);

/** Every emitter that is lit at some time in 0..until, asking in steps of `step` seconds. */
function seen(spec: EffectSpec, step: number, until: number) {
  const sim = buildEffectSim(truss, lights, spec)!;
  const ever = emitters.map(() => false);
  for (let t = 0; t <= until + 1e-9; t += step) lit(sim.levels(t)).forEach((on, i) => on && (ever[i] = true));
  return ever;
}

test("trimmed, the first emitter is lit from the start and the last is hit at the end of the path", () => {
  const sim = buildEffectSim(truss, lights, base)!;
  const start = lit(sim.levels(0));
  assert.equal(start[0], true);
  assert.equal(start[7], false);
  // At the end of the way, the last emitter has been hit for a while and the plane is at its far edge.
  const pose: Pose = { at: [0, 0, 0], direction: [0, 0, 0] };
  sim.pose(base.time, pose);
  const edge = (emitters[7].position[0] + emitters[7].size[0] / 2) * 1;
  assert.ok(Math.abs(pose.at[0] - edge) < 1e-6, `plane at ${pose.at[0]}, far edge of the last emitter at ${edge}`);
  assert.equal(lit(sim.levels(base.time))[7], true);
  // And the path starts at the near edge of the first.
  sim.pose(0, pose);
  assert.ok(Math.abs(pose.at[0] - (emitters[0].position[0] - emitters[0].size[0] / 2)) < 1e-6);
});

test("every emitter is lit in every mode, however coarse the steps", () => {
  for (const mode of ["once", "repeat", "pingpong"] as const) {
    for (const step of [0.001, 0.1, 0.5]) {
      assert.deepEqual(seen({ ...base, mode }, step, 8), emitters.map(() => true), `${mode} at steps of ${step}`);
    }
  }
});

test("the answer depends on the time only", () => {
  const a = buildEffectSim(truss, lights, { ...base, mode: "pingpong" })!;
  const b = buildEffectSim(truss, lights, { ...base, mode: "pingpong" })!;
  for (const t of [0, 0.7, 3.9, 1.1, 5.55]) assert.deepEqual(structuredClone(a.levels(t)), structuredClone(b.levels(t)));
  // Out of order, and having been asked other times in between.
  const first = structuredClone(a.levels(3.9));
  a.levels(0.1);
  assert.deepEqual(structuredClone(a.levels(3.9)), first);
});

test("an emitter is full for the hold, then fades off to nothing over the fade time", () => {
  const sim = buildEffectSim(truss, lights, base)!;
  const hit = 0; // The first emitter, hit when the path starts.
  assert.equal(sim.levels(hit + HOLD - 0.001).bar[0], 255);
  const half = sim.levels(hit + HOLD + base.fade / 2).bar[0];
  assert.ok(half > 100 && half < 155, `${half}`);
  assert.equal(sim.levels(hit + HOLD + base.fade + 0.001).bar[0], 0);
  assert.ok(Number.isFinite(sim.endsAt) && sim.endsAt >= base.time);
  assert.equal(buildEffectSim(truss, lights, { ...base, mode: "repeat" })!.endsAt, Infinity);
});

test("untrimmed, the volume goes the whole path and emitters off the path's ends are only hit when it passes them", () => {
  const sim = buildEffectSim(truss, lights, { ...base, trim: false })!;
  const pose: Pose = { at: [0, 0, 0], direction: [0, 0, 0] };
  sim.pose(0, pose);
  assert.deepEqual(pose.at, [-5000, 3000, 0]);
  assert.deepEqual(pose.direction, [1, 0, 0]);
  // Halfway through the path it is in the middle of the bar.
  assert.equal(lit(sim.levels(1))[3], true);
});

test("a path with no two points apart gives nothing", () => {
  assert.equal(buildEffectSim(truss, lights, { ...base, points: [[0, 0, 0], [0, 0, 0.5]] }), null);
});

test("a bent path turns the plane at the corner", () => {
  const spec: EffectSpec = { ...base, trim: false, points: [[-1000, 3000, 0], [0, 3000, 0], [0, 3000, 1000]] };
  const sim = buildEffectSim(truss, lights, spec)!;
  const pose: Pose = { at: [0, 0, 0], direction: [0, 0, 0] };
  sim.pose(1.9, pose);
  assert.deepEqual(pose.direction, [0, 0, 1]);
});
