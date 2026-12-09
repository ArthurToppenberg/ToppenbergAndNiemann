"use client";

import { memo, useState } from "react";
import { DockviewReact, themeDark } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { Slider } from "@app/ui/components/slider";
import { CHANNELS, getLevel, isActive, setActive, setLevel } from "../lib/dmx.ts";
import { copy } from "../lib/copy.ts";
import { Tab } from "./Dock";
import { Panel } from "./Panel";

const t = copy.programming;

/** The bottom half of the page: a panel, named like those of the truss section, with a fader for every channel.
 * It slides in and out of the bottom of the page like a drawer; the bar on its top edge stays in view. */
export function Programming() {
  const [open, setOpen] = useState(true);
  const Icon = open ? ChevronDown : ChevronUp;
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
      {/* Always the full height, so the faders are laid out once; it slides with a transform, which doesn't resize them. */}
      <div className={`flex h-1/2 shrink-0 flex-col border-t transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "" : "translate-y-[calc(100%-2.25rem)]"}`}>
        <div className="flex h-9 shrink-0 items-center justify-center px-2">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-expanded={open}
            aria-label={open ? t.collapse : t.expand}
            title={open ? t.collapse : t.expand}
            onClick={() => setOpen(!open)}
          >
            <Icon aria-hidden />
          </Button>
        </div>
        {/* Isolated, so dockview's own stacking stays under dialogs and menus. */}
        <section className="isolate min-h-0 flex-1 overflow-hidden">
          <DockviewReact
            theme={themeDark}
            components={components}
            defaultTabComponent={Tab}
            onReady={({ api }) => api.addPanel({ id: "faders", component: "faders", title: t.title })}
          />
        </section>
      </div>
    </div>
  );
}

/** What the panel holds: a fader for every channel. Moving one changes what the DMX device sends. */
function Faders() {
  return (
    <Panel>
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex min-h-0 flex-1 gap-1 overflow-x-auto p-3">
          {Array.from({ length: CHANNELS }, (_, i) => (
            <Fader key={i} channel={i + 1} />
          ))}
        </div>
      </div>
    </Panel>
  );
}

const components = { faders: Faders };

const Fader = memo(function Fader({ channel }: { channel: number }) {
  const [value, setValue] = useState(() => getLevel(channel));
  const [active, setAct] = useState(() => isActive(channel));
  return (
    <div className="flex w-12 shrink-0 flex-col items-center gap-2">
      <span className="flex h-6 w-11 items-center justify-center rounded-[2px] border border-black/70 bg-gradient-to-b from-zinc-200 to-zinc-300 text-xs leading-none font-bold tabular-nums text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.7)]">
        {channel}
      </span>
      <Slider
        orientation="vertical"
        min={0}
        max={255}
        value={[value]}
        aria-label={t.channel(channel)}
        className="min-h-0 flex-1 justify-center"
        onValueChange={(next) => {
          const level = typeof next === "number" ? next : next[0];
          setLevel(channel, level);
          setValue(level);
          // Dragging a channel up switches it on; it stays on until the button switches it off.
          if (level > 0 && !active) {
            setActive(channel, true);
            setAct(true);
          }
        }}
      />
      <span className="text-xs tabular-nums">{value}</span>
      <button
        type="button"
        aria-pressed={active}
        aria-label={t.active(channel)}
        className="flex h-10 w-11 flex-col items-center justify-center gap-1.5 rounded-[3px] border border-black bg-gradient-to-b from-zinc-600 to-zinc-800 shadow-[0_2px_3px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.15)] outline-none focus-visible:ring-3 focus-visible:ring-ring/60 active:translate-y-px active:brightness-90"
        onClick={() => {
          setActive(channel, !active);
          setAct(!active);
        }}
      >
        <span aria-hidden className={`h-1.5 w-6 rounded-full ${active ? "bg-signal shadow-[0_0_6px_var(--signal)]" : "bg-black/70"}`} />
        <span aria-hidden className="text-[10px] leading-none font-bold tracking-wider text-zinc-200">
          {t.on}
        </span>
      </button>
    </div>
  );
});
