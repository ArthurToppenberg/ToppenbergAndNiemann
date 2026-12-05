"use client";

import { DockviewDefaultTab, DockviewReact, themeDark, type DockviewApi, type IDockviewPanelHeaderProps } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { StageToolbox, StageView } from "@app/stage-3d/editor";
import { editorCopy } from "@app/stage-3d/editor-copy";
import { copy } from "../lib/copy.ts";
import { DesignsPanel } from "./DesignsPanel";

const t = copy.layout;

/** Where this browser keeps the layout. Change the number if a saved one can no longer be read. */
const STORAGE = "tn-app:layout:2";

const TITLES = { view: t.view3d, toolbox: editorCopy.toolbox, designs: copy.designs.heading };
type PanelId = keyof typeof TITLES;

/** Below this width, in px, the saved designs start as a tab over the 3D view instead of beside it. */
const NARROW = 700;

/** The width, in px, a panel beside the 3D view starts with. */
const WIDTH = { toolbox: 232, designs: 300 };

function add(api: DockviewApi, id: PanelId) {
  const narrow = api.width < NARROW;
  const base = { id, component: id, title: TITLES[id] };
  if (id === "view") api.addPanel({ ...base, renderer: "always" });
  if (id === "toolbox") api.addPanel({ ...base, position: { direction: "left" }, initialWidth: narrow ? 136 : WIDTH.toolbox, minimumWidth: 120 });
  if (id === "designs") {
    const view = api.getPanel("view");
    if (narrow && view) api.addPanel({ ...base, position: { referencePanel: view, direction: "within" }, inactive: true });
    else api.addPanel({ ...base, position: { direction: "right" }, initialWidth: WIDTH.designs, minimumWidth: 220 });
  }
}

function addDefaults(api: DockviewApi) {
  add(api, "view");
  add(api, "toolbox");
  add(api, "designs");
  // Adding a column shares the width out again, so the starting widths are set once all are there.
  if (api.width >= NARROW) {
    api.getPanel("toolbox")?.api.setSize({ width: WIDTH.toolbox });
    api.getPanel("designs")?.api.setSize({ width: WIDTH.designs });
  }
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
  designs: DesignsPanel,
};

/** No panel can be closed. */
const Tab = (props: IDockviewPanelHeaderProps) => <DockviewDefaultTab {...props} hideClose />;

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
