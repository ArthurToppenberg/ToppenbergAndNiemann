import {
  CORNER_LEG,
  TABLE_WIDTH,
  PROFILE,
  TEE_LENGTH,
  corner,
  defineStage,
  djTable,
  euroLongLight,
  euroShortLight,
  movingHead,
  HEAD_BOX,
  stairville,
  straight,
  tee,
} from "./stage-model.ts";

// Gantry of two free-standing legs joined by a top beam, with LED bars hanging below it.
// The beam runs corner, straight, T junction (stem pointing back), straight, corner.
// Leg height is assumed from a photo, not measured.
const LEG_HEIGHT = 2500;
const SPAN = 2500;
const BAR_LENGTH = 1000;
// Bar centres along the beam. Each side has two 2 m euro lights (each built from two long
// ones stacked) outboard, and a Stairville next to the T junction.
const RIGHT_START = CORNER_LEG + SPAN + TEE_LENGTH;
const EURO_X = [
  ["left-0", CORNER_LEG + SPAN * 0.15],
  ["left-1", CORNER_LEG + SPAN * 0.5],
  ["right-0", RIGHT_START + SPAN * 0.5],
  ["right-1", RIGHT_START + SPAN * 0.85],
] as const;
const STAIRVILLE_X = [
  ["left", CORNER_LEG + SPAN * 0.85],
  ["right", RIGHT_START + SPAN * 0.15],
] as const;

// Heads hang in the gaps between the bars, two per side.
const HEAD_X = [0.325, 0.675].flatMap((f) => [
  CORNER_LEG + SPAN * f,
  RIGHT_START + SPAN * f,
]);

// Short euro lights lie on the top face: one on each corner, four along the beam.
const SHORT_LENGTH = 500;
const SHORT_X = [
  0,
  ...[0.25, 0.75]
    .flatMap((f) => [CORNER_LEG + SPAN * f, RIGHT_START + SPAN * f])
    .map((x) => x - SHORT_LENGTH / 2),
  CORNER_LEG * 2 + SPAN * 2 + TEE_LENGTH - CORNER_LEG,
];

const width = CORNER_LEG * 2 + SPAN * 2 + TEE_LENGTH;
const beamY = LEG_HEIGHT + CORNER_LEG - PROFILE;
const barY = beamY - BAR_LENGTH;
const leftSpanX = CORNER_LEG;
const teeX = leftSpanX + SPAN;
const rightSpanX = teeX + TEE_LENGTH;

export const largeTripod = defineStage("large-tripod", "Large tripod", [
  djTable(
    "dj-table",
    (width - TABLE_WIDTH) / 2,
    "stands in the middle, under the T junction",
  ),
  straight("leg-left", 0, 0, LEG_HEIGHT, "vertical", "left leg"),
  straight(
    "leg-right",
    width - PROFILE,
    0,
    LEG_HEIGHT,
    "vertical",
    "right leg",
  ),
  corner("corner-left", 0, LEG_HEIGHT, false, undefined, true),
  corner("corner-right", width - CORNER_LEG, LEG_HEIGHT, true, undefined, true),
  straight("beam-left", leftSpanX, beamY, SPAN, "horizontal", "top beam, left"),
  ...HEAD_X.map((x, i) =>
    movingHead(
      `moving-head-${i}`,
      x - HEAD_BOX.w / 2,
      beamY - HEAD_BOX.h,
      "hanging from the top beam",
    ),
  ),
  ...SHORT_X.map((x, i) =>
    euroShortLight(
      `euro-short-${i}`,
      x,
      LEG_HEIGHT + CORNER_LEG,
      "lying on the top face",
    ),
  ),
  tee("tee", teeX, beamY, "top beam, middle"),
  straight(
    "beam-right",
    rightSpanX,
    beamY,
    SPAN,
    "horizontal",
    "top beam, right",
  ),
  ...STAIRVILLE_X.map(([id, x]) =>
    stairville(
      `stairville-${id}`,
      x - 35,
      barY,
      "vertical",
      "hanging from the top beam",
    ),
  ),
  ...EURO_X.flatMap(([id, x]) =>
    [0, 1].map((i) =>
      euroLongLight(
        `euro-${id}-${i}`,
        x - 35,
        beamY - BAR_LENGTH * (i + 1),
        `2 m bar, piece ${i + 1} of 2`,
        "vertical",
      ),
    ),
  ),
]);
