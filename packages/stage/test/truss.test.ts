// Where the truss tubes run: each kind of piece in each way it can stand, and every truss part of the
// stages in fixtures/stages.json, against the tubes @app/truss gave them when the fixture was written.

import assert from "node:assert/strict";
import { test } from "node:test";
import { loadStage } from "../src/load";
import { djTable, speaker } from "@app/gear";
import { TRUSS_KINDS, corner, cross, straight, tee, truss, type TrussPart } from "@app/truss";
import { flatten } from "@app/truss/test/flatten";
import stages from "./fixtures/stages.json";
import fixtures from "./fixtures/truss.json";

const parts: Record<string, TrussPart> = {};

// Both sides of the diagonals' two layouts (under a metre and from a metre up), and too short for any.
for (const length of [300, 500, 600, 750, 800, 1000, 2500]) {
  parts[`straight ${length} horizontal`] = straight("s", 100, 200, length, "horizontal");
}
for (const length of [800, 2500]) {
  parts[`straight ${length} vertical`] = straight("s", 100, 200, length, "vertical");
  parts[`straight ${length} depth`] = straight("s", 100, 200, length, "depth");
  parts[`straight ${length} depth set back`] = straight("s", 100, 200, length, "depth", undefined, 495);
}
parts["straight 800 vertical set back"] = straight("s", 100, 200, 800, "vertical", undefined, 3205);
for (const mirror of [false, true]) {
  for (const flip of [false, true]) {
    for (const depthwise of [false, true]) {
      const name = ["corner", mirror && "mirror", flip && "flip", depthwise && "depthwise"].filter(Boolean).join(" ");
      parts[name] = corner("c", 100, 200, mirror, undefined, flip, undefined, depthwise);
    }
  }
}
parts["corner set back"] = corner("c", 100, 200, true, undefined, true, 2995, true);
parts["tee"] = tee("t", 100, 200);
parts["cross"] = cross("x", 100, 200);

for (const { design } of stages) {
  for (const part of loadStage(design).parts.filter((p) => TRUSS_KINDS.includes(p.kind))) {
    parts[`${design.id}/${part.id}`] = part;
  }
}

const expected: Record<string, ReturnType<typeof flatten>> = fixtures;

test("there are tubes written down for every part, and a part for all of them", () => {
  assert.deepEqual(Object.keys(parts).sort(), Object.keys(expected).sort());
});

for (const [name, part] of Object.entries(parts)) {
  test(`tubes of ${name}`, () => {
    assert.deepEqual(flatten(truss(part)), expected[name]);
  });
}

test("anything else has no tubes", () => {
  for (const part of [djTable("dj", 0), speaker("s", "EON710", 0, 0)]) {
    assert.deepEqual(truss(part), { chords: [], braces: [], ends: [], bends: [] });
  }
});
