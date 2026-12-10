"use client";

import { useEffect, useState } from "react";
import { parseLightsData } from "@app/fixtures";
import type { Autosave } from "./autosave.ts";
import { dmx as live, type Dmx } from "./dmx.ts";
import { levelsOf, lightsOf } from "./lights.ts";
import { parsePatchData } from "./patch.ts";

/** What the patched lights' channels send now, by the light's id, kept up to date with every change of what is sent, whoever makes it. `output` is the DMX output to show: the live one, or that of a preview. The lights and the patch are read once. */
export function useLevels(lights: Autosave, patch: Autosave, output: Dmx = live) {
  const [placed] = useState(() => lightsOf(parseLightsData(lights.data()) ?? { fixtures: [] }));
  const read = () => levelsOf(placed, parsePatchData(patch.data()), output.getLevel);
  const [levels, setLevels] = useState(read);
  useEffect(() => {
    const show = () => setLevels(levelsOf(placed, parsePatchData(patch.data()), output.getLevel));
    show();
    return output.onLevels(show);
  }, [placed, patch, output]);
  return levels;
}
