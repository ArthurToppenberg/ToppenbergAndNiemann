"use client";

import { useState } from "react";
import { DockviewDefaultTab, DockviewReact, themeDark, type DockviewApi, type IDockviewPanelHeaderProps } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { StageToolbox, StageView } from "@app/editor";
import { editorCopy } from "@app/editor/copy";
import { Button } from "@app/ui/components/button";
import { copy } from "../lib/copy.ts";
import { Panel } from "./Panel";

const t = copy.layout;

/** Where this browser keeps the layout. Change the number if a saved one can no longer be read. */
const STORAGE = "tn-app:layout:4";

const TITLES = { view: t.view3d, toolbox: editorCopy.toolbox };
type PanelId = keyof typeof TITLES;

/** The share of the page the sidebar starts with, here and on the configuration page. */
export const SIDEBAR_SHARE = 0.2;

function add(api: DockviewApi, id: PanelId) {
  const base = { id, component: id, title: TITLES[id] };
  if (id === "view") api.addPanel({ ...base, renderer: "always" });
  if (id === "toolbox") api.addPanel({ ...base, position: { direction: "left" }, initialWidth: Math.round(api.width * SIDEBAR_SHARE), minimumWidth: 120 });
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

const KINDS = ["truss", "lights"] as const;

/** The toolbox panel: its truss and its lights, one at a time. */
function Components() {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("truss");
  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex shrink-0 gap-1 p-2 pb-0">
        {KINDS.map((k) => (
          <Button key={k} size="sm" variant={k === kind ? "secondary" : "ghost"} aria-pressed={k === kind} className="flex-1" onClick={() => setKind(k)}>
            {t[k]}
          </Button>
        ))}
      </div>
      <StageToolbox kind={kind} className="min-h-0 flex-1 content-start overflow-y-auto overscroll-contain p-2" />
    </div>
  );
}

const components = {
  view: () => (
    <Panel>
      <StageView className="size-full" />
    </Panel>
  ),
  toolbox: () => (
    <Panel>
      <Components />
    </Panel>
  ),
};

/** No panel can be closed. */
export const Tab = (props: IDockviewPanelHeaderProps) => <DockviewDefaultTab {...props} hideClose />;

/** The panels of the workspace: split, and resized by dragging the edges between them. The panels themselves cannot be dragged around. */
export function Dock() {
  return (
    <DockviewReact
      theme={themeDark}
      disableDnd
      components={components}
      defaultTabComponent={Tab}
      onReady={({ api }) => {
        restore(api);
        api.onDidLayoutChange(() => remember(api));
      }}
    />
  );
}
