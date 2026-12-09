"use client";

import { useEffect, useState } from "react";
import { parseLightsData } from "@app/fixtures";
import type { Autosave } from "./autosave.ts";
import { onLevels, sentLevel } from "./dmx.ts";
import { levelsOf, lightsOf } from "./lights.ts";
import { parsePatchData } from "./patch.ts";

/** What the patched lights' channels send now, by the light's id, kept up to date as the faders move. The lights and the patch are read once. */
export function useLevels(lights: Autosave, patch: Autosave) {
  const [placed] = useState(() => lightsOf(parseLightsData(lights.data()) ?? { fixtures: [] }));
  const [levels, setLevels] = useState(() => levelsOf(placed, parsePatchData(patch.data()), sentLevel));
  useEffect(() => onLevels(() => setLevels(levelsOf(placed, parsePatchData(patch.data()), sentLevel))), [placed, patch]);
  return levels;
}
