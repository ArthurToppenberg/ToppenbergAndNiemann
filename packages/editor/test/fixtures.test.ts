// The fixtures' data: every channel belongs to an emitter, and what the toolbox and the stock are built from.

import assert from "node:assert/strict";
import { test } from "node:test";
import { FIXTURES, LIGHT_PIECES, LIGHT_STOCK, STAIRVILLE, fixtureById } from "@app/fixtures";

const { profile } = fixtureById("stairville")!;

test("the Stairville has 24 channels and 8 emitters, one for each segment", () => {
  assert.equal(profile.channels.length, 24);
  assert.equal(profile.emitters.length, 8);
});

test("each emitter is lit by one red, one green and one blue channel, and every channel by one emitter", () => {
  const used = profile.emitters.flatMap((e) => e.channels);
  assert.deepEqual([...used].sort((a, b) => a - b), Array.from({ length: 24 }, (_, i) => i + 1));
  for (const e of profile.emitters) assert.deepEqual(e.channels.map((c) => profile.channels[c - 1].function), ["red", "green", "blue"]);
});

test("the emitters lie side by side along the bar, without a gap or overlap bigger than the LEDs' own spacing", () => {
  const xs = profile.emitters.map((e) => e.position[0]);
  assert.deepEqual(xs, [...xs].sort((a, b) => a - b));
  const { columns, pitch, led } = STAIRVILLE;
  const first = profile.emitters[0];
  assert.ok(Math.abs(first.position[0] - first.size[0] / 2 + led / 2 - -((columns - 1) * pitch) / 2) < 1e-9);
  for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - 10 * pitch) < 1e-9);
});

test("the toolbox and the stock are built from the fixtures", () => {
  assert.deepEqual(LIGHT_PIECES.map((p) => p.id), FIXTURES.map((f) => f.id));
  assert.equal(LIGHT_STOCK.stairville, 2);
  const part = LIGHT_PIECES[0].part;
  assert.deepEqual([part.x, part.y, part.w, part.h, part.segments], [-532, -32.5, 1064, 65, 8]);
});
