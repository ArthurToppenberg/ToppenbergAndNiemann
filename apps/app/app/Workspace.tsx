"use client";

import { useEffect, useState } from "react";
import { StageEditorProvider } from "@app/editor";
import { editorCopy } from "@app/editor/copy";
import { LIGHT_STOCK, parseLightsData, type LightsData } from "@app/fixtures";
import { TRUSS_STOCK, type TrussData } from "@app/truss";
import type { Autosave } from "../lib/autosave.ts";
import { onLevels, sentLevel } from "../lib/dmx.ts";
import { levelsOf, lightsOf } from "../lib/lights.ts";
import { parsePatchData } from "../lib/patch.ts";
import { Dock } from "./Dock";

/** A universe's truss and lights: the editor, handing every change to the autosave of its part. */
export function Workspace({ truss, lights, patch }: { truss: Autosave; lights: Autosave; patch: Autosave }) {
  const [opened] = useState(() => ({ truss: truss.data() as TrussData, lights: lights.data() as LightsData }));
  // What the patched lights' channels send now, which the emitters glow.
  const [placed] = useState(() => lightsOf(parseLightsData(lights.data()) ?? { fixtures: [] }));
  const [levels, setLevels] = useState(() => levelsOf(placed, parsePatchData(patch.data()), sentLevel));
  useEffect(() => onLevels(() => setLevels(levelsOf(placed, parsePatchData(patch.data()), sentLevel))), [placed, patch]);
  return (
    <StageEditorProvider
      labels={editorCopy}
      stock={TRUSS_STOCK}
      design={opened.truss}
      lightStock={LIGHT_STOCK}
      lights={opened.lights}
      levels={levels}
      onLoad={(complete) => {
        if (!complete.truss) truss.hold();
        if (!complete.lights) lights.hold();
      }}
      onDesign={truss.change}
      onLights={lights.change}
    >
      {/* Isolated, so dockview's own stacking stays under dialogs and menus. */}
      <div className="isolate min-h-0 flex-1">
        <Dock />
      </div>
    </StageEditorProvider>
  );
}
