"use client";

import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DockviewReact, themeDark } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { ChannelFunction } from "@app/fixtures";
import { StageShow } from "@app/editor/show";
import { parseLightsData } from "@app/fixtures";
import { parseTrussData } from "@app/truss";
import { Button } from "@app/ui/components/button";
import { Slider } from "@app/ui/components/slider";
import type { Autosave } from "../lib/autosave.ts";
import { CHANNELS, getLevel, isActive, setActive, setLevel } from "../lib/dmx.ts";
import { copy } from "../lib/copy.ts";
import { channelOwners, lightsOf, type Light } from "../lib/lights.ts";
import { parsePatchData } from "../lib/patch.ts";
import { useLevels } from "../lib/use-levels.ts";
import { ChannelIcon } from "./ChannelIcon";
import { Tab } from "./Dock";
import { Panel } from "./Panel";

const t = copy.programming;

/** Faders next to each other that belong to the same light, or to none. */
type Group = { light: Light | null; channels: { channel: number; function?: ChannelFunction }[] };

const GroupsContext = createContext<Group[]>([]);

/** The stage in 3D behind the page, to see what the lights do. Read-only: what is on it can't be changed from here. */
function Stage({ truss, lights, patch }: { truss: Autosave; lights: Autosave; patch: Autosave }) {
  const stage = useMemo(() => ({ truss: parseTrussData(truss.data()) ?? { pieces: [] }, lights: parseLightsData(lights.data()) ?? { fixtures: [] } }), [truss, lights]);
  const levels = useLevels(lights, patch);
  // The drawer lies over the bottom half.
  return <StageShow className="absolute inset-0" truss={stage.truss} lights={stage.lights} levels={levels} covered={0.5} />;
}

/** The stage in 3D, and over its bottom half a panel, named like those of the truss section, with a fader for every channel.
 * It slides in and out of the bottom of the page like a drawer; the bar on its top edge stays in view. */
export function Programming({ truss, lights, patch }: { truss: Autosave; lights: Autosave; patch: Autosave }) {
  const [open, setOpen] = useState(true);
  /** Which light each channel sends to, from the patch as it was when the section was opened. */
  const groups = useMemo(() => {
    const owners = channelOwners(lightsOf(parseLightsData(lights.data()) ?? { fixtures: [] }), parsePatchData(patch.data()));
    const groups: Group[] = [];
    for (let channel = 1; channel <= CHANNELS; channel++) {
      const owner = owners.get(channel);
      const light = owner?.light ?? null;
      if (groups.at(-1)?.light?.id !== light?.id || groups.length === 0) groups.push({ light, channels: [] });
      groups.at(-1)!.channels.push({ channel, function: owner?.light.channelList[owner.index].function });
    }
    return groups;
  }, [lights, patch]);
  const Icon = open ? ChevronDown : ChevronUp;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
      <Stage truss={truss} lights={lights} patch={patch} />
      {/* Always the full height, so the faders are laid out once; it slides with a transform, which doesn't resize them. */}
      <div className={`relative flex h-1/2 shrink-0 flex-col border-t bg-background transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "" : "translate-y-[calc(100%-2.25rem)]"}`}>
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
          <GroupsContext.Provider value={groups}>
            <DockviewReact
              theme={themeDark}
              disableDnd
              components={components}
              defaultTabComponent={Tab}
              onReady={({ api }) => {
                api.addPanel({ id: "faders", component: "faders", title: t.title });
                api.addPanel({ id: "path", component: "path", title: t.path, position: { referencePanel: "faders", direction: "within" }, inactive: true });
                api.addPanel({ id: "effects", component: "effects", title: t.effects, position: { referencePanel: "faders", direction: "right" } });
              }}
            />
          </GroupsContext.Provider>
        </section>
      </div>
    </div>
  );
}

/** What the panel holds: a fader for every channel. Moving one changes what the DMX device sends. */
function Faders() {
  const groups = useContext(GroupsContext);
  return (
    <Panel>
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto px-3 py-2">
          {groups.map(({ light, channels }) => (
            <div key={channels[0].channel} className="flex min-h-0 shrink-0 flex-col gap-1">
              {/* The light in its own colour, like its cells in the address view; none above channels that go nowhere. */}
              {light ? (
                <div
                  className="flex h-5 shrink-0 items-center rounded-[3px] border border-black px-2 shadow-[0_1px_2px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.28)]"
                  style={{ background: `linear-gradient(to bottom, color-mix(in srgb, ${light.color}, white 22%), ${light.color} 70%)` }}
                >
                  <span className="sticky left-3 min-w-0 truncate text-[11px] leading-none font-bold tracking-wide text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.7)]">{light.name}</span>
                </div>
              ) : (
                <div aria-hidden className="h-5 shrink-0" />
              )}
              <div className="flex min-h-0 flex-1 gap-1">
                {channels.map((c) => (
                  <Fader key={c.channel} channel={c.channel} function={c.function} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/** A tab next to DMX, still empty. */
function Path() {
  return <div className="size-full" />;
}

/** The right half of the page, still empty. */
function Effects() {
  return <div className="size-full" />;
}

const components = { faders: Faders, path: Path, effects: Effects };

const Fader = memo(function Fader({ channel, function: fn }: { channel: number; function?: ChannelFunction }) {
  const [value, setValue] = useState(() => getLevel(channel));
  const [active, setAct] = useState(() => isActive(channel));
  const slider = useRef<HTMLDivElement>(null);
  const level = useRef(value);
  level.current = value;
  const change = (next: number) => {
    setLevel(channel, next);
    setValue(next);
    level.current = next;
    // Dragging a channel up switches it on; it stays on until the button switches it off.
    if (next > 0 && !isActive(channel)) {
      setActive(channel, true);
      setAct(true);
    }
  };
  /** The mouse wheel over the slider moves it: up raises it. Native, since a React wheel listener can't stop the page from scrolling. */
  useEffect(() => {
    const el = slider.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const step = Math.sign(-e.deltaY) * Math.max(1, Math.round(Math.abs(e.deltaY) / 10));
      const next = Math.min(255, Math.max(0, level.current + step));
      if (next !== level.current) change(next);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel]);
  return (
    <div className="flex w-12 shrink-0 flex-col items-center gap-1">
      <span className="flex h-5 w-11 items-center justify-center rounded-[2px] border border-black/70 bg-gradient-to-b from-zinc-200 to-zinc-300 text-xs leading-none font-bold tabular-nums text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.7)]">
        {channel}
      </span>
      {/* What the channel does to its light; the same space is kept above channels that go nowhere. */}
      {fn ? <ChannelIcon function={fn} /> : <span aria-hidden className="size-5 shrink-0" />}
      <div ref={slider} className="flex min-h-0 w-full flex-1 justify-center">
      <Slider
        orientation="vertical"
        min={0}
        max={255}
        value={[value]}
        aria-label={t.channel(channel)}
        className="min-h-0 flex-1 justify-center"
        onValueChange={(next) => change(typeof next === "number" ? next : next[0])}
      />
      </div>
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
