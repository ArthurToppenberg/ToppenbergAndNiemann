"use client";

import { DockviewDefaultTab, DockviewReact, themeDark, type DockviewApi, type IDockviewPanelHeaderProps } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { StageToolbox, StageView } from "@app/stage-3d/editor";
import { editorCopy } from "@app/stage-3d/editor-copy";
import { copy } from "../lib/copy.ts";

const t = copy.layout;

/** Where this browser keeps the layout. Change the number if a saved one can no longer be read. */
const STORAGE = "tn-app:layout:3";

const TITLES = { view: t.view3d, toolbox: editorCopy.toolbox };
type PanelId = keyof typeof TITLES;

/** Below this width, in px, the toolbox starts narrower. */
const NARROW = 700;

function add(api: DockviewApi, id: PanelId) {
  const base = { id, component: id, title: TITLES[id] };
  if (id === "view") api.addPanel({ ...base, renderer: "always" });
  if (id === "toolbox") api.addPanel({ ...base, position: { direction: "left" }, initialWidth: api.width < NARROW ? 136 : 232, minimumWidth: 120 });
}

function addDefaults(api: DockviewApi) {
  add(api, "view");
  add(api, "toolbox");
}

/** The layout this browser last had, or else the default one. */
function restore(api: DockviewApi) {
  try {
    const saved = window.localStorage.getItem(STORAGE);
    if (saved) {
      api.fromJSON(JSON.parse(saved));
      if (api.getPanel("view")) return;
    }
  } catch (error) {
    console.error("The saved layout could not be read", error);
  }
  api.clear();
  addDefaults(api);
}

function remember(api: DockviewApi) {
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(api.toJSON()));
  } catch {
    // Storage full or blocked: the layout just isn't kept.
  }
}

const components = {
  view: () => <StageView className="size-full" />,
  toolbox: () => <StageToolbox className="h-full content-start overflow-y-auto overscroll-contain bg-card p-2" />,
};

/** No panel can be closed. */
export const Tab = (props: IDockviewPanelHeaderProps) => <DockviewDefaultTab {...props} hideClose />;

/** The panels of the workspace: split, tabbed and moved around by dragging their tabs. */
export function Dock() {
  return (
    <DockviewReact
      theme={themeDark}
      components={components}
      defaultTabComponent={Tab}
      onReady={({ api }) => {
        restore(api);
        api.onDidLayoutChange(() => remember(api));
      }}
    />
  );
}
