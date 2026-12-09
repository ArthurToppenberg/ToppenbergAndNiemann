// The Stairville LED Bar 240/8 RGB DMX 30°, run in its 24-channel mode: everything we say about it except how it
// looks in 3D (./3d). No three.js here.

import type { Channel, Emitter, Fixture } from "../types";

/**
 * Its sizes, in mm with y up from the floor (a front view). The manual gives 1064 × 65 × 88: `length`, `height`
 * (the face with the LEDs) and `foot` (taken to be the brackets' feet, front to back). The rest is measured off
 * its drawing and product photos: the housing is `body` long, end cap to end cap, and `depth` deep, and the
 * brackets hold its middle `reach` from what they are mounted on.
 * 3 rows of 80 LEDs: each of the 8 segments is 10 columns.
 */
export const STAIRVILLE = { length: 1064, height: 65, foot: 88, body: 1000, depth: 60, reach: 130, columns: 80, rows: 3, pitch: 12.1, rowPitch: 13.5, led: 10 };

const SEGMENTS = 8;

const COLORS = [
  { function: "red", name: "rød" },
  { function: "green", name: "grøn" },
  { function: "blue", name: "blå" },
] as const;

/** The 24-channel mode (manual p. 37): red, green and blue of segment 1, then of segment 2, and so on to segment 8. */
const channels: Channel[] = Array.from({ length: SEGMENTS }, (_, s) => COLORS.map((c) => ({ function: c.function, name: `Segment ${s + 1} ${c.name}` }))).flat();

/**
 * One emitter for each segment, lit by its red, green and blue channels. Segment 1 is the left end of the model;
 * the manual doesn't say which end it is on the real bar, so that is not checked. An emitter is as wide and high
 * as the LEDs it holds (10 columns of 3 rows), and sits in the plane of the LEDs, just in front of the board.
 */
const emitters: Emitter[] = (() => {
  const { columns, rows, pitch, rowPitch, led, depth } = STAIRVILLE;
  const perSegment = columns / SEGMENTS;
  const z = depth / 2 - 12 + 1;
  return Array.from({ length: SEGMENTS }, (_, s) => ({
    position: [(s - (SEGMENTS - 1) / 2) * perSegment * pitch, 0, z],
    size: [(perSegment - 1) * pitch + led, (rows - 1) * rowPitch + led],
    channels: COLORS.map((_, c) => s * COLORS.length + c + 1),
  }));
})();

export const stairville: Fixture = {
  id: "stairville",
  name: "Stairville LED Bar 240/8 RGB DMX 30°",
  detail: "LED-bjælke, 1 m, 8 segmenter",
  width: STAIRVILLE.length,
  height: STAIRVILLE.height,
  stock: 2,
  profile: { channels, emitters },
};
