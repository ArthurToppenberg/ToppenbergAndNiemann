"use client";

import { useEffect, useMemo, useState } from "react";
import type { LevelsSource } from "@app/editor/show";
import { parseLightsData } from "@app/fixtures";
import type { Autosave } from "./autosave.ts";
import { dmx as live, type Dmx } from "./dmx.ts";
import { levelsOf, lightsOf, type Light } from "./lights.ts";
import { parsePatchData } from "./patch.ts";

/** The levels of `placed` as `output` sends them. The patch is read once, not on every change of the levels: only the configuration changes it, and that is a section of its own. */
function levelsSource(placed: Light[], patch: Autosave, output: Dmx): LevelsSource {
  const patched = parsePatchData(patch.data());
  return { get: () => levelsOf(placed, patched, output.getLevel), subscribe: output.onLevels };
}

/** The placed lights and the patch, read once, and the source of what `output` sends on them: the live output, or that of a preview. */
export function useLevelsSource(lights: Autosave, patch: Autosave, output: Dmx = live) {
  const [placed] = useState(() => lightsOf(parseLightsData(lights.data()) ?? { fixtures: [] }));
  return useMemo(() => levelsSource(placed, patch, output), [placed, patch, output]);
}

/** What the patched lights' channels send now, kept up to date with every change of what is sent, whoever makes it. For what has to be drawn by React; the 3D view of the programming takes the source instead. */
export function useLevels(lights: Autosave, patch: Autosave, output: Dmx = live) {
  const source = useLevelsSource(lights, patch, output);
  const [levels, setLevels] = useState(source.get);
  useEffect(() => {
    const show = () => setLevels(source.get());
    show();
    return source.subscribe(show);
  }, [source]);
  return levels;
}
