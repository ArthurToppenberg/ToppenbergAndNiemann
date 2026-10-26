import {
  CORNER_LEG,
  PROFILE,
  TABLE_WIDTH,
  corner,
  defineStage,
  djTable,
  euroLongLight,
  stairville,
  straight,
} from "./stage-model.ts";

const BASE_LENGTH = 2500;
// Straight sections stacked on each corner, bottom to top. Edit to change arm height.
const ARM_SEGMENTS = [800, 800];
const LIGHT_GAP = 30;

const width = CORNER_LEG * 2 + BASE_LENGTH;
const armTop = CORNER_LEG + ARM_SEGMENTS.reduce((a, b) => a + b, 0);
const arms = (["left", "right"] as const).map((side) => {
  const x = side === "left" ? 0 : width - PROFILE;
  let y = CORNER_LEG;
  const sections = ARM_SEGMENTS.map((length, i) => {
    const part = straight(`arm-${side}-${i}`, x, y, length, "vertical", `${side} arm, section ${i + 1}`);
    y += length;
    return part;
  });
  return { side, x, sections };
});

const lightsStart = CORNER_LEG + (BASE_LENGTH - 2000 - LIGHT_GAP) / 2;

export const uStage = defineStage("u-stage", "U-shaped stage", [
  corner("corner-left", 0, 0),
  corner("corner-right", width - CORNER_LEG, 0, true),
  straight("base", CORNER_LEG, 0, BASE_LENGTH, "horizontal"),
  ...arms.flatMap((a) => a.sections),
  ...[0, 1].map((i) =>
    euroLongLight(`euro-${i}`, lightsStart + i * (1000 + LIGHT_GAP), PROFILE / 2 - 35, "mounted on the base"),
  ),
  ...arms.map((a) =>
    stairville(`stairville-${a.side}`, a.x + PROFILE / 2 - 35, (CORNER_LEG + armTop) / 2 - 500, "vertical", `mounted on the ${a.side} arm`),
  ),
  djTable("dj-table", (width - TABLE_WIDTH) / 2, "stands inside the U"),
]);
