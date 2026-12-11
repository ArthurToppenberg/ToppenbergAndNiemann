// What an effect does as a function of time: every emitter the volume goes through is lit, whatever the frames.

import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureById, type LightsData } from "@app/fixtures";
import { buildEffectSim, type EffectSpec, type Pose } from "../src/effect-sim";

// One Stairville bar lying along x, its eight emitters from x = -462 to 462, hanging at 3 m.
const lights: LightsData = { fixtures: [{ id: "bar", type: "stairville", position: [0, 3000, 0], turn: 0, yaw: 0, tilt: 0, pan: 0, roll: 0 }] };
const truss = { pieces: [] };
const emitters = fixtureById("stairville")!.profile.emitters;
// The default emitter: it starts at half, goes to full at 0.2 of its duration and goes dark at the end.
const emitter: EffectSpec["emitter"] = { duration: 0.5, color: "#ff8000", curve: [{ x: 0, y: 0.5 }, { x: 0.2, y: 1 }, { x: 1, y: 0 }] };
const base: EffectSpec = { points: [[-5000, 3000, 0], [5000, 3000, 0]], time: 2, mode: "once", emitter, trim: true };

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

test("an emitter plays its curve from the hit, and is dark when it is over", () => {
  const sim = buildEffectSim(truss, lights, base)!;
  const hit = 0; // The first emitter, hit when the path starts.
  // Half at the hit, full at the second point (0.2 of 0.5 s), and nothing at the end of the duration.
  assert.equal(sim.levels(hit).bar[0], 128);
  assert.equal(sim.levels(hit + 0.1).bar[0], 255);
  // The volume lets go of the first emitter (contact seconds in), and the curve is then at its second point for that much longer.
  const contact = (emitters[0].size[0] / (emitters[7].position[0] + emitters[7].size[0] / 2 - (emitters[0].position[0] - emitters[0].size[0] / 2))) * base.time;
  const wait = Math.max(0, contact - 0.1);
  const middle = sim.levels(hit + 0.3 + wait).bar[0];
  assert.ok(middle > 100 && middle < 155, `${middle}`);
  assert.equal(sim.levels(hit + 0.5 + wait).bar[0], 0);
  assert.ok(Number.isFinite(sim.endsAt) && sim.endsAt >= base.time);
  assert.equal(buildEffectSim(truss, lights, { ...base, mode: "repeat" })!.endsAt, Infinity);
});

test("the curve waits at its second point while the volume is in contact, and goes on when it lets go", () => {
  // A slow volume: the first emitter (84 mm wide, or so) is in contact for a good while.
  const slow = buildEffectSim(truss, lights, { ...base, time: 40, emitter: { ...emitter, duration: 1 } })!;
  const contact = (emitters[0].size[0] / (emitters[7].position[0] + emitters[7].size[0] / 2 - (emitters[0].position[0] - emitters[0].size[0] / 2))) * 40;
  // Past the second point (0.2 s) and still in contact: full.
  assert.equal(slow.levels(0.3).bar[0], 255);
  assert.equal(slow.levels(contact - 0.01).bar[0], 255);
  // Let go: it plays on from the second point, so it is not yet dark a second after.
  assert.ok(slow.levels(contact + 0.5).bar[0] > 0);
  assert.equal(slow.levels(contact + 0.2 + 0.81).bar[0], 0);
});

test("an emitter whose curve ends above 0 stays at that level, and the effect is never over", () => {
  const stays: EffectSpec = { ...base, emitter: { ...emitter, curve: [{ x: 0, y: 0 }, { x: 0.2, y: 1 }, { x: 1, y: 0.5 }] } };
  const sim = buildEffectSim(truss, lights, stays)!;
  assert.equal(sim.levels(10).bar[0], 128);
  assert.equal(sim.endsAt, Infinity);
});

test("an emitter that is not hit yet is left alone, and the dimmer is never written", () => {
  const sim = buildEffectSim(truss, lights, base)!;
  const levels = sim.levels(0).bar;
  // The last emitter's channels are still 0 at the start, which the output ignores for a channel never lit.
  assert.deepEqual(levels.slice(7 * 3, 8 * 3), [0, 0, 0]);
  const profile = fixtureById("stairville")!.profile;
  profile.channels.forEach((channel, i) => channel.function === "dimmer" && assert.equal(sim.levels(1).bar[i], 0));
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
