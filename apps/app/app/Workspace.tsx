"use client";

import { useState } from "react";
import { TRUSS_STOCK } from "@app/stage";
import { StageEditorProvider } from "@app/stage-3d/editor";
import { editorCopy } from "@app/stage-3d/editor-copy";
import type { Autosave } from "../lib/autosave.ts";
import { Dock } from "./Dock";

/** A universe's truss: the editor, handing every change to `autosave`. */
export function Workspace({ autosave }: { autosave: Autosave }) {
  const [opened] = useState(autosave.code);
  return (
    <StageEditorProvider labels={editorCopy} stock={TRUSS_STOCK} design={opened} onLoad={(complete) => !complete && autosave.hold()} onDesign={autosave.change}>
      {/* Isolated, so dockview's own stacking stays under dialogs and menus. */}
      <div className="isolate min-h-0 flex-1">
        <Dock />
      </div>
    </StageEditorProvider>
  );
}
