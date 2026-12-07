// The stage loader. fixtures/stages.json holds copies of the website's three designs and the models they
// loaded as when it was written. They are copies so that changing a stage on the website breaks nothing here;
// the designs as they are now only have to load.

import assert from "node:assert/strict";
import { test } from "node:test";
import { loadStage } from "../src/load";
import type { StageModel } from "../src/model";
import largeTripod from "../../../apps/web/app/lib/stages/large-tripod.json";
import uStageRotated from "../../../apps/web/app/lib/stages/u-stage-rotated.json";
import uStage from "../../../apps/web/app/lib/stages/u-stage.json";
import stages from "./fixtures/stages.json";

/** The model as plain JSON: the map as pairs, and no fields that are only there as `undefined`. */
const plain = (model: StageModel) => JSON.parse(JSON.stringify({ ...model, required: [...model.required] }));

for (const { design, model } of stages) {
  test(`${design.id} loads as the same model`, () => {
    assert.deepEqual(plain(loadStage(design)), model);
  });
}

for (const design of [uStage, uStageRotated, largeTripod]) {
  test(`the website's ${design.id} loads, one part for each entry`, () => {
    assert.deepEqual(
      loadStage(design).parts.map((p) => p.id),
      design.parts.map((p) => p.id),
    );
  });
}

test("every type of part loads", () => {
  const at = { x: 0, y: 0 };
  const model = loadStage({
    id: "all",
    name: "All",
    parts: [
      { type: "straight", id: "straight", ...at, length: 800, direction: "depth", z: 0, note: "n" },
      { type: "corner", id: "corner", ...at, mirror: true, flip: true, depthwise: true, z: 10 },
      { type: "tee", id: "tee", ...at },
      { type: "cross", id: "cross", ...at },
      { type: "euro-long", id: "euro-long", ...at },
      { type: "euro-short", id: "euro-short", ...at },
      { type: "stairville", id: "stairville", ...at, direction: "horizontal" },
      { type: "moving-head", id: "moving-head", ...at },
      { type: "led-par", id: "led-par", ...at },
      { type: "smoke-machine", id: "smoke-machine", ...at },
      { type: "speaker", id: "speaker", model: "EON712", ...at },
      { type: "subwoofer", id: "subwoofer", ...at },
      { type: "dj-table", id: "dj-table", x: 0 },
    ],
  });
  assert.deepEqual(
    model.parts.map((p) => [p.kind, p.name]),
    [
      ["straight", "Lige sektion, 80 cm"],
      ["corner", "2-vejs 90°-hjørne"],
      ["tee", "3-vejs T-samling"],
      ["cross", "4-vejs samling (Nixpro)"],
      ["euro", "Euro-lys, lang"],
      ["euro", "Euro-lys, kort"],
      ["stairville", "Stairville"],
      ["moving", "Prolights Fury 400S moving head"],
      ["par", "LED flat par RGB"],
      ["smoke", "Røgmaskine"],
      ["speaker", "JBL EON712"],
      ["subwoofer", "18 inch subwoofer"],
      ["table", "DJ-bord"],
    ],
  );
});

const part = { type: "tee", id: "t", x: 0, y: 0 };
const section = { type: "straight", id: "s", x: 0, y: 0, length: 800, direction: "horizontal" };
const stage = (...parts: unknown[]) => ({ id: "s1", name: "N", parts });
const types = "straight, corner, tee, cross, euro-long, euro-short, stairville, moving-head, led-par, smoke-machine, speaker, subwoofer, dj-table";

const errors: [string, unknown, string][] = [
  ["not an object", [], "A stage design must be a JSON object"],
  ["nothing", null, "A stage design must be a JSON object"],
  ["no id", { name: "N", parts: [part] }, 'A stage design needs an "id"'],
  ["an empty id", { id: "", name: "N", parts: [part] }, 'A stage design needs an "id"'],
  ["no name", { id: "s1", parts: [part] }, 'Stage "s1": "name" is missing'],
  ["no parts", { id: "s1", name: "N" }, 'Stage "s1": "parts" must be a non-empty list'],
  ["an empty list of parts", stage(), 'Stage "s1": "parts" must be a non-empty list'],
  ["an unknown field on the stage", { ...stage(part), colour: 1 }, 'Stage "s1": unknown field "colour"'],
  ["a part that is no object", stage(1), 'Stage "s1", part 1: must be an object'],
  ["an unknown type", stage({ ...part, type: "wheel" }), `Stage "s1", part 1 ("t"): "type" must be one of ${types}`],
  ["an unknown field on a part", stage({ ...part, z: 1 }), 'Stage "s1", part 1 ("t"): unknown field "z" for a tee'],
  ["a part with no id", stage({ type: "tee", x: 0, y: 0 }), 'Stage "s1", part 1: "id" is missing'],
  ["a missing field", stage(part, { type: "tee", id: "u", x: 0 }), 'Stage "s1", part 2 ("u"): "y" is missing'],
  ["text for a number", stage({ ...part, x: "0" }), 'Stage "s1", part 1 ("t"): "x" must be a number (mm)'],
  ["an endless number", stage({ ...part, x: Infinity }), 'Stage "s1", part 1 ("t"): "x" must be a number (mm)'],
  ["a number for a note", stage({ ...part, note: 1 }), 'Stage "s1", part 1 ("t"): "note" must be text'],
  ["text for a yes or no", stage({ type: "corner", id: "c", x: 0, y: 0, flip: "yes" }), 'Stage "s1", part 1 ("c"): "flip" must be true or false'],
  ["a wrong run", stage({ ...section, direction: "up" }), 'Stage "s1", part 1 ("s"): "direction" must be "horizontal", "vertical" or "depth"'],
  [
    "a light running backwards",
    stage({ type: "stairville", id: "l", x: 0, y: 0, direction: "depth" }),
    'Stage "s1", part 1 ("l"): "direction" must be "horizontal" or "vertical"',
  ],
  [
    "an unknown speaker",
    stage({ type: "speaker", id: "p", model: "EON715", x: 0, y: 0 }),
    'Stage "s1", part 1 ("p"): "model" must be one of "EON710", "EON712"',
  ],
  ["no length at all", stage({ ...section, length: 0 }), 'Stage "s1", part 1 ("s"): "length" must be above 0'],
  ["in front of the front", stage({ ...section, z: -1 }), 'Stage "s1", part 1 ("s"): "z" must be 0 or more (mm behind the front)'],
  ["an id used twice", stage(part, part), 'Stage "s1": part id "t" is used twice'],
];

for (const [name, design, message] of errors) {
  test(`refuses ${name}`, () => {
    assert.throws(() => loadStage(design), { name: "Error", message });
  });
}
