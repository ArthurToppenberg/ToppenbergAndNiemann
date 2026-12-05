"use client";

import { useEffect, useState } from "react";
import { DockviewDefaultTab, DockviewReact, themeDark, type DockviewApi, type IDockviewPanelHeaderProps, type IDockviewPanelProps } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { ExternalLink, LayoutPanelLeft, RotateCcw } from "lucide-react";
import { StageToolbox, StageView } from "@app/stage-3d/editor";
import { editorCopy } from "@app/stage-3d/editor-copy";
import { Button } from "@app/ui/components/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@app/ui/components/dropdown-menu";
import { copy } from "../lib/copy.ts";
import { DesignsPanel } from "./DesignsPanel";

const t = copy.layout;

/** Where this browser keeps the layout. Change the number if a saved one can no longer be read. */
const STORAGE = "tn-app:layout:1";

const TITLES = { view: t.view3d, toolbox: editorCopy.toolbox, designs: copy.designs.heading };
type PanelId = keyof typeof TITLES;
/** The panels that can be closed and opened again. The 3D view is always there: it holds the editor. */
const OPTIONAL: PanelId[] = ["toolbox", "designs"];

/** Below this width, in px, the saved designs start as a tab over the 3D view instead of beside it. */
const NARROW = 700;

/** The width, in px, a panel beside the 3D view starts with. */
const WIDTH = { toolbox: 232, designs: 300 };

function add(api: DockviewApi, id: PanelId) {
  const narrow = api.width < NARROW;
  const base = { id, component: id, title: TITLES[id] };
  if (id === "view") api.addPanel({ ...base, tabComponent: "fixed", renderer: "always" });
  if (id === "toolbox") api.addPanel({ ...base, position: { direction: "left" }, initialWidth: narrow ? 136 : WIDTH.toolbox, minimumWidth: 120 });
  if (id === "designs") {
    const view = api.getPanel("view");
    if (narrow && view && view.api.location.type === "grid") api.addPanel({ ...base, position: { referencePanel: view, direction: "within" }, inactive: true });
    else api.addPanel({ ...base, position: { direction: "right" }, initialWidth: WIDTH.designs, minimumWidth: 220 });
  }
}

function addDefaults(api: DockviewApi) {
  add(api, "view");
  OPTIONAL.forEach((id) => add(api, id));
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
  const layout = api.toJSON();
  // Not with a window popped out: loading the page again may not open windows by itself.
  if (layout.popoutGroups?.length) return;
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(layout));
  } catch {
    // Storage full or blocked: the layout just isn't kept.
  }
}

/** A window of its own gets the styles from dockview, but not what the fonts and the theme hang on. */
function dress({ document: other }: Window) {
  other.documentElement.className = document.documentElement.className;
  other.body.className = document.body.className;
}

function ViewPanel({ api }: IDockviewPanelProps) {
  const [popout, setPopout] = useState(() => (api.location.type === "popout" ? api.location.getWindow() : null));
  useEffect(() => {
    const moved = api.onDidLocationChange(({ location }) => setPopout(location.type === "popout" ? location.getWindow() : null));
    return () => moved.dispose();
  }, [api]);
  useEffect(() => {
    if (popout) dress(popout);
  }, [popout]);
  return <StageView popout={popout} className="size-full" />;
}

const components = {
  view: ViewPanel,
  toolbox: () => <StageToolbox className="h-full content-start overflow-y-auto overscroll-contain bg-card p-2" />,
  designs: DesignsPanel,
};

const tabComponents = { fixed: (props: IDockviewPanelHeaderProps) => <DockviewDefaultTab {...props} hideClose /> };

/** The panels of the workspace: split, tabbed and moved around by dragging their tabs. */
export function Dock({ onReady }: { onReady: (api: DockviewApi) => void }) {
  return (
    <DockviewReact
      theme={themeDark}
      components={components}
      tabComponents={tabComponents}
      onReady={({ api }) => {
        restore(api);
        api.onDidLayoutChange(() => remember(api));
        onReady(api);
      }}
    />
  );
}

/** Opening and closing panels, moving the 3D view to a second screen, and starting the layout over. */
export function LayoutMenu({ api, onBlocked }: { api: DockviewApi; onBlocked: () => void }) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const changed = api.onDidLayoutChange(() => redraw((n) => n + 1));
    return () => changed.dispose();
  }, [api]);

  const popOut = async () => {
    const view = api.getPanel("view");
    if (!view) return;
    if (!(await api.addPopoutGroup(view))) onBlocked();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="sm" variant="ghost" />}>
        <LayoutPanelLeft aria-hidden />
        <span className="max-sm:sr-only">{t.menu}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {OPTIONAL.map((id) => (
          <DropdownMenuCheckboxItem
            key={id}
            checked={!!api.getPanel(id)}
            onCheckedChange={(open) => {
              const panel = api.getPanel(id);
              if (!open) panel?.api.close();
              else if (!panel) add(api, id);
            }}
          >
            {TITLES[id]}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={api.getPanel("view")?.api.location.type === "popout"} onClick={popOut}>
          <ExternalLink aria-hidden />
          {t.popout}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            api.clear();
            addDefaults(api);
          }}
        >
          <RotateCcw aria-hidden />
          {t.reset}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
