// A truss's tubes as plain rows of numbers, rounded to a thousandth of a mm, for comparing with the fixtures.

import type { Truss } from "../src/truss";

const row = (...points: number[][]) => points.flat().map((n) => Math.round(n * 1000) / 1000 + 0);

export const flatten = (t: Truss) => ({
  chords: t.chords.map((c) => row(c.from, c.to)),
  braces: t.braces.map((b) => row(b.from, b.to)),
  ends: t.ends.map((e) => row(e.at, e.out, e.side)),
  bends: t.bends.map((b) => row(b)),
});
