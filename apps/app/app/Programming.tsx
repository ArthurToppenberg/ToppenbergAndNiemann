"use client";

import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { DockviewReact, themeDark } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { ChevronDown, ChevronUp, GripVertical, Plus, Trash2 } from "lucide-react";
import type { ChannelFunction } from "@app/fixtures";
import { nodeColor } from "@app/editor/node-colors";
import { StageShow, type Point } from "@app/editor/show";
import { parseLightsData } from "@app/fixtures";
import { parseTrussData } from "@app/truss";
import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Slider } from "@app/ui/components/slider";
import type { Autosave } from "../lib/autosave.ts";
import { CHANNELS, getLevel, isActive, setActive, setLevel } from "../lib/dmx.ts";
import { copy } from "../lib/copy.ts";
import { channelOwners, lightsOf, type Light } from "../lib/lights.ts";
import { parsePatchData } from "../lib/patch.ts";
import { MAX_NAME, nameFree, nextName, parsePathsData, type Path, type PathsData, type Selected } from "../lib/paths.ts";
import { useLevels } from "../lib/use-levels.ts";
import { ChannelIcon } from "./ChannelIcon";
import { Tab, restoreLayout, rememberLayout } from "./Dock";
import { Panel } from "./Panel";

const t = copy.programming;

/** Where this browser keeps the layout of this section, and whether the drawer was open. */
const LAYOUT = "tn-app:layout:programming";
const DRAWER = "tn-app:drawer:programming";

/** Faders next to each other that belong to the same light, or to none. */
type Group = { light: Light | null; channels: { channel: number; function?: ChannelFunction }[] };

const GroupsContext = createContext<Group[]>([]);

/** A path being dragged by its handle: a drop on the garbage can deletes it. */
type PathDrag = { id: number; x: number; y: number; bin: boolean };

const overBin = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("[data-bin]") != null;

/** The paths made so far and which one is selected. Kept here, not in the tab, which is gone while another tab shows. */
const PathsContext = createContext<{
  paths: Path[];
  selected: Selected | null;
  add: () => void;
  addPoint: (id: number) => void;
  rename: (id: number, name: string) => void;
  /** The path being dragged towards the garbage can, and where the pointer is. */
  drag: PathDrag | null;
  grab: (e: ReactPointerEvent, id: number) => void;
  select: (id: number) => void;
  deselect: () => void;
  pick: (id: number, point: number) => void;
  move: (point: number, at: Point) => void;
}>({ paths: [], selected: null, add: () => {}, addPoint: () => {}, rename: () => {}, drag: null, grab: () => {}, select: () => {}, deselect: () => {}, pick: () => {}, move: () => {} });

/** The stage in 3D behind the page, to see what the lights do. Read-only: what is on it can't be changed from here, only the points of the selected path. */
function Stage({ truss, lights, patch }: { truss: Autosave; lights: Autosave; patch: Autosave }) {
  const { paths, selected, move } = useContext(PathsContext);
  const path = selected && paths.find((p) => p.id === selected.id);
  const nodes = useMemo(() => (path && selected ? { key: String(path.id), points: path.points, active: selected.point } : null), [path, selected]);
  const stage = useMemo(() => ({ truss: parseTrussData(truss.data()) ?? { pieces: [] }, lights: parseLightsData(lights.data()) ?? { fixtures: [] } }), [truss, lights]);
  const levels = useLevels(lights, patch);
  // The drawer lies over the bottom half.
  return <StageShow className="absolute inset-0" truss={stage.truss} lights={stage.lights} levels={levels} covered={0.5} nodes={nodes} onNodeMove={move} />;
}

/** The stage in 3D, and over its bottom half a panel, named like those of the truss section, with a fader for every channel.
 * It slides in and out of the bottom of the page like a drawer; the bar on its top edge stays in view. */
export function Programming({ truss, lights, patch, paths: saved }: { truss: Autosave; lights: Autosave; patch: Autosave; paths: Autosave }) {
  // Only ever drawn in the browser, so it can start as it was left.
  const [open, setOpenNow] = useState(() => {
    try {
      return window.localStorage.getItem(DRAWER) !== "closed";
    } catch {
      return true;
    }
  });
  const setOpen = (value: boolean) => {
    setOpenNow(value);
    try {
      window.localStorage.setItem(DRAWER, value ? "open" : "closed");
    } catch {
      // Storage full or blocked: it just isn't kept.
    }
  };
  // The paths are saved with the universe: every change goes to autosave. What was saved is only read here, once.
  const [data, setData] = useState<PathsData>(() => parsePathsData(saved.data()) ?? { next: 0, paths: [] });
  const latest = useRef(data);
  const update = (change: (now: PathsData) => PathsData) => {
    latest.current = change(latest.current);
    setData(latest.current);
    saved.change(latest.current);
  };
  const paths = data.paths;
  const [selected, setSelected] = useState<Selected | null>(null);
  const [drag, setDrag] = useState<PathDrag | null>(null);
  const grab = (e: ReactPointerEvent, id: number) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setDrag({ id, x: e.clientX, y: e.clientY, bin: overBin(e.clientX, e.clientY) });
  };
  const dragged = drag?.id;
  useEffect(() => {
    if (dragged === undefined) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, bin: overBin(e.clientX, e.clientY) });
    // Only a drop on the garbage can deletes the path, worked out from where the pointer is let go.
    const up = (e: PointerEvent) => {
      if (overBin(e.clientX, e.clientY)) {
        update((now) => ({ ...now, paths: now.paths.filter((p) => p.id !== dragged) }));
        setSelected((now) => (now?.id === dragged ? null : now));
      }
      setDrag(null);
    };
    const stop = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragged]);
  const pathsApi = useMemo(
    () => ({
      paths,
      selected,
      add: () => update((now) => ({ next: now.next + 1, paths: [...now.paths, { id: now.next, name: nextName(now.paths), points: [] }] })),
      // A new point is the next number, and has the arrows at once.
      addPoint: (id: number) => {
        const count = latest.current.paths.find((p) => p.id === id)?.points.length ?? 0;
        update((now) => ({ ...now, paths: now.paths.map((p) => (p.id === id ? { ...p, points: [...p.points, null] } : p)) }));
        setSelected({ id, point: count });
      },
      // A name that is empty or already taken is not kept.
      rename: (id: number, name: string) => update((now) => (nameFree(now.paths, name, id) ? { ...now, paths: now.paths.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)) } : now)),
      drag,
      grab,
      select: (id: number) => setSelected((now) => (now?.id === id ? now : { id, point: null })),
      deselect: () => setSelected(null),
      // Pressing the point that has the arrows takes them off again, the path stays selected.
      pick: (id: number, point: number) => setSelected((now) => ({ id, point: now?.id === id && now.point === point ? null : point })),
      move: (point: number, at: Point) =>
        selected && update((now) => ({ ...now, paths: now.paths.map((p) => (p.id === selected.id ? { ...p, points: p.points.map((old, i) => (i === point ? at : old)) } : p)) })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paths, selected, drag],
  );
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
    <PathsContext.Provider value={pathsApi}>
      <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
        <Stage truss={truss} lights={lights} patch={patch} />
        {/* Always the full height, so the faders are laid out once; it slides with a transform, which doesn't resize them. */}
        <div
          className={`relative flex h-1/2 shrink-0 flex-col border-t bg-background transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "" : "translate-y-[calc(100%-2.25rem)]"}`}
        >
          <div className="flex h-9 shrink-0 items-center justify-center px-2">
            <Button variant="ghost" size="icon-sm" aria-expanded={open} aria-label={open ? t.collapse : t.expand} title={open ? t.collapse : t.expand} onClick={() => setOpen(!open)}>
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
                  restoreLayout(api, LAYOUT, ["faders", "paths", "volumes", "effects"], (api) => {
                    api.addPanel({ id: "faders", component: "faders", title: t.title });
                    api.addPanel({ id: "paths", component: "paths", title: t.paths, position: { referencePanel: "faders", direction: "within" }, inactive: true });
                    api.addPanel({ id: "volumes", component: "volumes", title: t.volumes, position: { referencePanel: "faders", direction: "within" }, inactive: true });
                    api.addPanel({ id: "effects", component: "effects", title: t.effects, position: { referencePanel: "faders", direction: "right" } });
                  });
                  rememberLayout(api, LAYOUT);
                }}
              />
            </GroupsContext.Provider>
          </section>
        </div>
      </div>
      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-card px-3 py-2 text-sm font-bold shadow-lg"
          style={{ left: drag.x, top: drag.y }}
        >
          {paths.find((p) => p.id === drag.id)?.name}
        </div>
      )}
    </PathsContext.Provider>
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

/** The name of a path, typed over in place. What is typed is only kept while it is a name no other path has; it is marked while it isn't, and the name that is kept comes back when the cell is left. */
function NameCell({ name, taken, onRename }: { name: string; taken: (name: string) => boolean; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? name;
  return (
    <Input
      className="h-8 w-28 rounded-none border-0 bg-transparent text-center font-bold shadow-none dark:bg-transparent"
      aria-label={t.pathName}
      aria-invalid={shown.trim() === "" || taken(shown)}
      maxLength={MAX_NAME}
      value={shown}
      onChange={(e) => {
        setDraft(e.target.value);
        onRename(e.target.value);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

/** A tab next to DMX: the paths made so far as a table, one row each, with a cell for every point. The selected path's row is highlighted and its points show in the scene. */
function Paths() {
  const { paths, selected, drag, add, addPoint, rename, grab, select, deselect, pick } = useContext(PathsContext);
  return (
    <div className="relative size-full">
      {/* In the top right of this window while a path is dragged: letting go over it deletes the path. */}
      {drag && (
        <div data-bin className="absolute top-2 right-2 z-10 size-16 rounded-full bg-black/70">
          <div className={`flex size-full items-center justify-center rounded-full ${drag.bin ? "bg-destructive text-white" : "text-destructive"}`}>
            <Trash2 aria-hidden className="size-8" />
          </div>
        </div>
      )}
      {/* A click beside the table lets the selected path go. */}
      <div className="flex size-full flex-col gap-2 overflow-auto p-2" onClick={(e) => e.target === e.currentTarget && deselect()}>
        <Button variant="ghost" size="icon-sm" className="self-start" aria-label={t.addPath} title={t.addPath} onClick={add}>
          <Plus aria-hidden />
        </Button>
        <table className="w-max border-collapse text-sm">
          <tbody>
            {paths.map((p) => {
              const rowSelected = selected?.id === p.id;
              return (
                <tr key={p.id} className={rowSelected ? "bg-sky-500/20" : ""} onClick={() => select(p.id)}>
                  <td className={`border border-border bg-muted/50 p-0 ${drag?.id === p.id ? "opacity-40" : ""}`}>
                    <span
                      role="button"
                      aria-label={t.dragPath}
                      title={t.dragPath}
                      className="flex h-8 w-8 cursor-grab touch-none items-center justify-center text-muted-foreground hover:text-foreground"
                      onPointerDown={(e) => grab(e, p.id)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <GripVertical aria-hidden className="size-4" />
                    </span>
                  </td>
                  <th className={`border border-border bg-muted/50 p-0 ${drag?.id === p.id ? "opacity-40" : ""}`}>
                    <NameCell name={p.name} taken={(name) => !nameFree(paths, name, p.id)} onRename={(name) => rename(p.id, name)} />
                  </th>
                  {p.points.map((at, i) => {
                    const active = rowSelected && selected.point === i;
                    return (
                      <td key={i} className="border border-border p-0">
                        <button
                          type="button"
                          aria-pressed={active}
                          className={`flex h-8 w-14 items-center justify-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${active ? "bg-sky-500/50" : "hover:bg-sky-500/10"}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            pick(p.id, i);
                          }}
                        >
                          {i + 1}
                          {/* Once the point has been placed. */}
                          {at && <span aria-hidden className="size-2 rounded-full" style={{ background: nodeColor(i) }} />}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border border-border p-0">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="h-8 w-10 rounded-none"
                      aria-label={t.addPoint}
                      title={t.addPoint}
                      onClick={(e) => {
                        e.stopPropagation();
                        addPoint(p.id);
                      }}
                    >
                      <Plus aria-hidden />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** A tab next to DMX, still empty. */
function Volumes() {
  return <div className="size-full" />;
}

type Effect = { id: number; name: string; volume: string; speed: number; repeating: boolean };

/** The right half of the page: the effects made so far, one row each. Only kept here for now. */
function Effects() {
  const [effects, setEffects] = useState<Effect[]>([]);
  const next = useRef(0);
  const change = (id: number, patch: Partial<Effect>) => setEffects((all) => all.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  return (
    <div className="flex size-full flex-col gap-2 overflow-y-auto p-2">
      <Button
        variant="ghost"
        size="icon-sm"
        className="self-start"
        aria-label={t.add}
        title={t.add}
        onClick={() => setEffects((all) => [...all, { id: next.current++, name: "", volume: "", speed: 0, repeating: false }])}
      >
        <Plus aria-hidden />
      </Button>
      {effects.map((e) => (
        <div key={e.id} className="flex shrink-0 items-center gap-2">
          <Input className="min-w-0 flex-[2]" placeholder={t.name} aria-label={t.name} value={e.name} onChange={(ev) => change(e.id, { name: ev.target.value })} />
          <Input className="min-w-0 flex-[2]" placeholder={t.path} aria-label={t.path} disabled />
          <Input className="w-24" type="number" placeholder={t.volume} aria-label={t.volume} value={e.volume} onChange={(ev) => change(e.id, { volume: ev.target.value })} />
          <Input
            className="w-24"
            type="number"
            min={0}
            max={255}
            placeholder={t.speed}
            aria-label={t.speed}
            value={e.speed}
            onChange={(ev) => change(e.id, { speed: Math.min(255, Math.max(0, Math.round(Number(ev.target.value)) || 0)) })}
          />
          <Button variant="outline" aria-pressed={e.repeating} aria-label={t.repeating} title={t.repeating} className="w-14" onClick={() => change(e.id, { repeating: !e.repeating })}>
            {e.repeating ? t.yes : t.no}
          </Button>
        </div>
      ))}
    </div>
  );
}

const components = { faders: Faders, paths: Paths, volumes: Volumes, effects: Effects };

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
