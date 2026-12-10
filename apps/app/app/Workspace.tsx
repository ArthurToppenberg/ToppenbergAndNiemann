"use client";

import { useState } from "react";
import { StageEditorProvider } from "@app/editor";
import { editorCopy } from "@app/editor/copy";
import { LIGHT_STOCK, type LightsData } from "@app/fixtures";
import type { ObjectsData } from "@app/objects";
import { TRUSS_STOCK, type TrussData } from "@app/truss";
import type { Autosave } from "../lib/autosave.ts";
import { useLevels } from "../lib/use-levels.ts";
import { Dock } from "./Dock";

/** A universe's truss, lights and objects: the editor, handing every change to the autosave of its part. */
export function Workspace({ truss, lights, objects, patch }: { truss: Autosave; lights: Autosave; objects: Autosave; patch: Autosave }) {
  const [opened] = useState(() => ({ truss: truss.data() as TrussData, lights: lights.data() as LightsData, objects: objects.data() as ObjectsData }));
  // What the patched lights' channels send now, which the emitters glow.
  const levels = useLevels(lights, patch);
  return (
    <StageEditorProvider
      labels={editorCopy}
      stock={TRUSS_STOCK}
      design={opened.truss}
      lightStock={LIGHT_STOCK}
      lights={opened.lights}
      objects={opened.objects}
      levels={levels}
      onLoad={(complete) => {
        if (!complete.truss) truss.hold();
        if (!complete.lights) lights.hold();
        if (!complete.objects) objects.hold();
      }}
      onDesign={truss.change}
      onLights={lights.change}
      onObjects={objects.change}
    >
      {/* Isolated, so dockview's own stacking stays under dialogs and menus. */}
      <div className="isolate min-h-0 flex-1">
        <Dock />
      </div>
    </StageEditorProvider>
  );
}
