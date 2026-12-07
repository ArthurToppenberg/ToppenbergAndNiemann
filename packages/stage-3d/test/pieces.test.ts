// The editor's pieces: their order (a saved code names a piece by its place in TRUSS_PIECES), their ends
// and their tubes, as they were when the fixture was written.

import assert from "node:assert/strict";
import { test } from "node:test";
import { truss } from "@app/stage";
import { TRUSS_PIECES } from "../src/pieces";
import { flatten } from "../../stage/test/flatten";
import fixtures from "./fixtures/pieces.json";

test("the pieces and their order", () => {
  assert.deepEqual(
    TRUSS_PIECES.map((p) => p.id),
    fixtures.map((p) => p.id),
  );
});

for (const { id, name, ports, alike, tubes } of fixtures) {
  test(`${id}: name, ends and tubes`, () => {
    const piece = TRUSS_PIECES.find((p) => p.id === id)!;
    assert.equal(piece.name, name);
    assert.deepEqual(JSON.parse(JSON.stringify(piece.ports)), ports);
    assert.deepEqual(piece.alike ?? [], alike);
    assert.deepEqual(flatten(truss(piece.part)), tubes);
  });
}
