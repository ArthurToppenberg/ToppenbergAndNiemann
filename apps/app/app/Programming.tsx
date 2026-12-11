"use client";

import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { DockviewReact, themeDark, type DockviewApi } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { ArrowLeftRight, ArrowRightToLine, ChevronDown, ChevronUp, Box, Flag, GripVertical, Eye, Hourglass, Import, Link2, LogIn, Play, Plus, Repeat, Route, Scissors, Square, Timer, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ChannelFunction } from "@app/fixtures";
import { nodeColor } from "@app/editor/node-colors";
import type { EffectSpec } from "@app/editor/effect-sim";
import { StageShow, type EffectShow, type Point } from "@app/editor/show";
import { parseLightsData } from "@app/fixtures";
import { parseObjectsData } from "@app/objects";
import { parseTrussData } from "@app/truss";
import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Slider } from "@app/ui/components/slider";
import type { Autosave } from "../lib/autosave.ts";
import { CHANNELS, isActive, onOutput, setActive, setLevel, shownLevel } from "../lib/dmx.ts";
import { copy } from "../lib/copy.ts";
import { channelOwners, lightsOf, type Light } from "../lib/lights.ts";
import { effectRunner, type Running } from "../lib/effect-runner.ts";
import { parsePatchData } from "../lib/patch.ts";
import { VOLUMES, type VolumeId } from "../lib/volumes.ts";
import { MAX_TIME, MODES, parseEffectsData, type Effect, type EffectsData } from "../lib/effects.ts";
import { MAX_NAME, nameFree, nextName, parsePathsData, type Path, type PathsData, type Selected } from "../lib/paths.ts";
import { useLevelsSource } from "../lib/use-levels.ts";
import { ChannelIcon } from "./ChannelIcon";
import { CurveEditor, type Curve } from "./CurveEditor";
import { Tab, restoreLayout, rememberLayout } from "./Dock";
import { Panel } from "./Panel";

const t = copy.programming;

/** Where this browser keeps the layout of this section, and whether the drawer was open. */
const LAYOUT = "tn-app:layout:programming";
const DRAWER = "tn-app:drawer:programming";

/** How much the mouse wheel changes the time of an effect, in seconds. */
const TIME_STEP = 0.05;

/** Faders next to each other that belong to the same light, or to none. */
type Group = { light: Light | null; channels: { channel: number; function?: ChannelFunction }[] };

const GroupsContext = createContext<Group[]>([]);

/** What is being dragged by its handle. A path, an effect or an emitter dropped on the garbage can of its window is deleted. A path dropped on an effect's path cell, or a volume (`id` is its place in `VOLUMES`) on its volume cell, is given to that effect. */
type Drag = {
  kind: "path" | "effect" | "volume" | "emitter";
  id: number;
  x: number;
  y: number;
  bin: boolean;
  /** The cell of an effect that the pointer is over. */ over: { effect: number; kind: "path" | "volume" } | null;
};

const overBin = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("[data-bin]") != null;

/** The cell of an effect that takes a path or a volume, at a point, if any. */
const cellAt = (x: number, y: number): Drag["over"] => {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-effect]");
  return cell ? { effect: Number(cell.dataset.dropEffect), kind: cell.dataset.dropKind as "path" | "volume" } : null;
};

const EffectsContext = createContext<{
  effects: Effect[];
  /** The effect that is selected (its row is highlighted). */
  selected: number | null;
  select: (id: number) => void;
  deselect: () => void;
  /** The effect that is running, and the only one: previewed in the scene, or `live`, with the lights really driven. It is kept outside the page (`effectRunner`), so a live one goes on while another section is open. It runs until it is stopped, or it has gone once if it is live. */
  running: Running | null;
  /** Starts the effect in the scene only, or live. Does nothing for one that has no path with two points placed and no volume. */
  preview: (id: number) => void;
  play: (id: number) => void;
  /** Stops what is running. */
  stop: () => void;
  add: () => void;
  change: (id: number, patch: Partial<Effect>) => void;
  /** Shows the Paths or Volumes tab, to drag from. */
  show: (tab: "paths" | "volumes") => void;
}>({
  effects: [],
  selected: null,
  select: () => {},
  deselect: () => {},
  running: null,
  preview: () => {},
  play: () => {},
  stop: () => {},
  add: () => {},
  change: () => {},
  show: () => {},
});

/** Which premade volume is selected, and so shown in the scene. */
const VolumeContext = createContext<{ selected: VolumeId | null; select: (volume: VolumeId) => void; deselect: () => void }>({ selected: null, select: () => {}, deselect: () => {} });

/** An emitter: how a light reacts when a volume hits it. Its curve is the intensity over its duration: it starts when a volume hits it, holds at its second point while the volume is in contact, and plays on to its end once the volume lets go. Only drawn so far: it is kept here while the page is open and isn't saved or used by anything. */
type Emitter = { id: number; name: string; duration: number; color: string; curve: Curve };

/** The icons of the three points of a curve: the volume entering, being in the volume, and the end of the duration. */
const CURVE_ICONS: [LucideIcon, LucideIcon, LucideIcon] = [LogIn, Box, Flag];

/** The emitters made so far. Kept here, not in the tab, which is gone while another tab shows. */
const EmittersContext = createContext<{ emitters: Emitter[]; add: () => void; change: (id: number, patch: Partial<Emitter>) => void }>({ emitters: [], add: () => {}, change: () => {} });

/** The paths made so far and which one is selected. Kept here, not in the tab, which is gone while another tab shows. */
const PathsContext = createContext<{
  paths: Path[];
  selected: Selected | null;
  add: () => void;
  addPoint: (id: number) => void;
  rename: (id: number, name: string) => void;
  /** What is being dragged towards a garbage can, and where the pointer is. */
  drag: Drag | null;
  grab: (e: ReactPointerEvent, kind: Drag["kind"], id: number) => void;
  select: (id: number) => void;
  deselect: () => void;
  pick: (id: number, point: number) => void;
  move: (point: number, at: Point) => void;
}>({ paths: [], selected: null, add: () => {}, addPoint: () => {}, rename: () => {}, drag: null, grab: () => {}, select: () => {}, deselect: () => {}, pick: () => {}, move: () => {} });

/** Calls `onOutside` when the pointer goes down anywhere but inside `ref`'s element. The 3D stage doesn't count as outside: the camera is turned and the arrows are pulled there. */
function useOutside(ref: RefObject<HTMLElement | null>, onOutside: () => void) {
  const now = useRef(onOutside);
  useEffect(() => {
    now.current = onOutside;
  });
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const target = e.target as Element;
      if (!ref.current?.contains(target) && !target.closest("[data-stage]")) now.current();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [ref]);
}

/** The placed points of the path an effect follows, if it can run: it has a volume and a path with two points or more placed. */
function routeOf(effect: Effect | undefined, paths: Path[]) {
  const route = effect?.volume ? paths.find((p) => p.id === effect.pathId)?.points.filter((p): p is Point => p !== null) : undefined;
  return route && route.length >= 2 ? route : null;
}

/** What an effect does, for its sim: its path (the placed points), time, mode, colour, fade and trim. Null if it can't run. */
function specOf(effect: Effect, paths: Path[]): EffectSpec | null {
  const points = routeOf(effect, paths);
  return points && { points, time: effect.time, mode: effect.mode, color: effect.color, fade: effect.fade, trim: effect.trim };
}

/** The stage in 3D behind the page, to see what the lights do. Read-only: what is on it can't be changed from here, only the points of the selected path. */
function Stage({ truss, lights, objects, patch }: { truss: Autosave; lights: Autosave; objects: Autosave; patch: Autosave }) {
  const { paths, selected, move } = useContext(PathsContext);
  const volume = useContext(VolumeContext).selected;
  const { effects, running } = useContext(EffectsContext);
  const path = selected && paths.find((p) => p.id === selected.id);
  const nodes = useMemo(() => (path && selected ? { key: String(path.id), points: path.points, active: selected.point } : null), [path, selected]);
  const stage = useMemo(
    () => ({ truss: parseTrussData(truss.data()) ?? { pieces: [] }, lights: parseLightsData(lights.data()) ?? { fixtures: [] }, objects: parseObjectsData(objects.data()) ?? { objects: [] } }),
    [truss, lights, objects],
  );
  // The lights show what the running effect sends: the live output, or the preview's own.
  const levels = useLevelsSource(lights, patch, running?.dmx);
  // A preview's volume is drawn where its sim has it by the clock; its lights show what it sends, like any other.
  const volumeOf = effects.find((f) => f.id === running?.id)?.volume;
  const effect: (EffectShow & { key: string }) | null = running && !running.live && volumeOf ? { key: String(running.start), sim: running.sim, start: running.start, volume: volumeOf } : null;
  // The drawer lies over the bottom half.
  return (
    <div data-stage className="absolute inset-0">
      <StageShow truss={stage.truss} lights={stage.lights} objects={stage.objects} levels={levels} covered={0.5} nodes={nodes} onNodeMove={move} volume={volume} effect={effect} />
    </div>
  );
}

/** The stage in 3D, and over its bottom half a panel, named like those of the truss section, with a fader for every channel.
 * It slides in and out of the bottom of the page like a drawer; the bar on its top edge stays in view. */
export function Programming({ truss, lights, objects, patch, paths: saved, effects: savedEffects }: { truss: Autosave; lights: Autosave; objects: Autosave; patch: Autosave; paths: Autosave; effects: Autosave }) {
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
  // The effects are saved with the universe the same way.
  const [effectsData, setEffectsData] = useState<EffectsData>(() => parseEffectsData(savedEffects.data()) ?? { next: 0, effects: [] });
  const latestEffects = useRef(effectsData);
  const updateEffects = (change: (now: EffectsData) => EffectsData) => {
    latestEffects.current = change(latestEffects.current);
    setEffectsData(latestEffects.current);
    savedEffects.change(latestEffects.current);
  };
  const effects = effectsData.effects;
  const [emitterData, setEmitterData] = useState<{ next: number; emitters: Emitter[] }>({ next: 0, emitters: [] });
  const [picked, setPicked] = useState<number | null>(null);
  const running = useSyncExternalStore(effectRunner.subscribe, effectRunner.get, () => null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const grab = (e: ReactPointerEvent, kind: Drag["kind"], id: number) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setDrag({ kind, id, x: e.clientX, y: e.clientY, bin: overBin(e.clientX, e.clientY), over: cellAt(e.clientX, e.clientY) });
  };
  const dragged = drag?.id;
  const draggedKind = drag?.kind;
  useEffect(() => {
    if (dragged === undefined) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, bin: overBin(e.clientX, e.clientY), over: cellAt(e.clientX, e.clientY) });
    // Worked out from where the pointer is let go.
    const up = (e: PointerEvent) => {
      const over = cellAt(e.clientX, e.clientY);
      if (draggedKind === "volume") {
        // A premade volume is never deleted: it is only given to an effect.
        if (over?.kind === "volume") updateEffects((now) => ({ ...now, effects: now.effects.map((f) => (f.id === over.effect ? { ...f, volume: VOLUMES[dragged] } : f)) }));
      } else if (draggedKind === "emitter") {
        // An emitter only goes to the garbage can.
        if (overBin(e.clientX, e.clientY)) setEmitterData((now) => ({ ...now, emitters: now.emitters.filter((m) => m.id !== dragged) }));
      } else if (draggedKind === "effect") {
        // An effect only goes to the garbage can; the path it follows stays.
        if (overBin(e.clientX, e.clientY)) {
          updateEffects((now) => ({ ...now, effects: now.effects.filter((f) => f.id !== dragged) }));
        }
      } else if (overBin(e.clientX, e.clientY)) {
        update((now) => ({ ...now, paths: now.paths.filter((p) => p.id !== dragged) }));
        // The effects that followed it follow nothing now; they stay.
        updateEffects((now) => ({ ...now, effects: now.effects.map((f) => (f.pathId === dragged ? { ...f, pathId: null } : f)) }));
        setSelected((now) => (now?.id === dragged ? null : now));
      } else if (over?.kind === "path") {
        updateEffects((now) => ({ ...now, effects: now.effects.map((f) => (f.id === over.effect ? { ...f, pathId: dragged } : f)) }));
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
  }, [dragged, draggedKind]);
  const [volume, setVolume] = useState<VolumeId | null>(null);
  const volumeApi = useMemo(() => ({ selected: volume, select: (v: VolumeId) => setVolume((now) => (now === v ? null : v)), deselect: () => setVolume(null) }), [volume]);
  const emittersApi = useMemo(
    () => ({
      emitters: emitterData.emitters,
      add: () =>
        setEmitterData((now) => ({
          next: now.next + 1,
          emitters: [
            ...now.emitters,
            { id: now.next, name: nextName(now.emitters), duration: 0.5, color: "#ffffff", curve: [{ x: 0, y: 0.5 }, { x: 0.2, y: 1 }, { x: 1, y: 0 }] },
          ],
        })),
      change: (id: number, patch: Partial<Emitter>) => setEmitterData((now) => ({ ...now, emitters: now.emitters.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
    }),
    [emitterData],
  );
  const dock = useRef<DockviewApi | null>(null);
  const start = async (id: number, live: boolean) => {
    const effect = latestEffects.current.effects.find((f) => f.id === id);
    const spec = effect && specOf(effect, latest.current.paths);
    if (!effect || !spec) return;
    // The sim is built on the stage as it is saved. It is loaded when first needed, so three.js stays out of the page until then.
    const { buildEffectSim } = await import("@app/editor/effect-sim");
    const sim = buildEffectSim(parseTrussData(truss.data()) ?? { pieces: [] }, parseLightsData(lights.data()) ?? { fixtures: [] }, spec);
    if (sim) effectRunner.start({ id, live, key: JSON.stringify(spec), sim }, parsePatchData(patch.data()));
  };
  // What runs follows its effect: it starts again from the beginning when its settings, path or volume change, and stops when it can't run any more (its path or volume taken off, or it is gone).
  const current = effects.find((f) => f.id === running?.id);
  const spec = current && specOf(current, paths);
  const specKey = spec ? JSON.stringify(spec) : null;
  useEffect(() => {
    if (!running) return;
    if (specKey === null) effectRunner.stop();
    else if (specKey !== running.key) void start(running.id, running.live);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, running]);
  // A preview only shows in this section; a live effect goes on when it is left.
  useEffect(
    () => () => {
      if (!effectRunner.get()?.live) effectRunner.stop();
    },
    [],
  );
  const effectsApi = useMemo(
    () => ({
      effects,
      selected: picked,
      select: (id: number) => setPicked(id),
      deselect: () => setPicked(null),
      running,
      preview: (id: number) => start(id, false),
      play: (id: number) => start(id, true),
      stop: effectRunner.stop,
      add: () =>
        updateEffects((now) => ({
          next: now.next + 1,
          effects: [...now.effects, { id: now.next, name: nextName(now.effects), pathId: null, time: 0.5, mode: "once", color: "#ffffff", fade: 0.5, trim: true }],
        })),
      change: (id: number, patch: Partial<Effect>) => updateEffects((now) => ({ ...now, effects: now.effects.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
      show: (tab: "paths" | "volumes") => dock.current?.getPanel(tab)?.api.setActive(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effects, picked, running],
  );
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
      <EffectsContext.Provider value={effectsApi}>
        <VolumeContext.Provider value={volumeApi}>
          <div className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
            <Stage truss={truss} lights={lights} objects={objects} patch={patch} />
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
                  <EmittersContext.Provider value={emittersApi}>
                    <DockviewReact
                      theme={themeDark}
                      disableDnd
                      components={components}
                      defaultTabComponent={Tab}
                      onReady={({ api }) => {
                        dock.current = api;
                        restoreLayout(api, LAYOUT, ["faders", "paths", "volumes", "emitters", "effects"], (api) => {
                          api.addPanel({ id: "faders", component: "faders", title: t.title });
                          api.addPanel({ id: "paths", component: "paths", title: t.paths, position: { referencePanel: "faders", direction: "within" }, inactive: true });
                          api.addPanel({ id: "volumes", component: "volumes", title: t.volumes, position: { referencePanel: "faders", direction: "within" }, inactive: true });
                          api.addPanel({ id: "emitters", component: "emitters", title: t.emitters, position: { referencePanel: "faders", direction: "within" }, inactive: true });
                          api.addPanel({ id: "effects", component: "effects", title: t.effects, position: { referencePanel: "faders", direction: "right" } });
                        });
                        rememberLayout(api, LAYOUT);
                      }}
                    />
                  </EmittersContext.Provider>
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
              {drag.kind === "volume" ? t.volumeNames[VOLUMES[drag.id]] : (drag.kind === "path" ? paths : drag.kind === "emitter" ? emitterData.emitters : effects).find((p) => p.id === drag.id)?.name}
            </div>
          )}
        </VolumeContext.Provider>
      </EffectsContext.Provider>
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
function NameCell({ name, taken, onRename, label = t.pathName }: { name: string; taken: (name: string) => boolean; onRename: (name: string) => void; label?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? name;
  return (
    <Input
      className="h-8 w-28 rounded-none border-0 bg-transparent text-center font-bold shadow-none dark:bg-transparent"
      aria-label={label}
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

/** A grey cell at the start of a row, which fades while its row is being dragged. */
function HeadCell({ kind, id, header, children }: { kind: Drag["kind"]; id: number; header?: boolean; children: ReactNode }) {
  const { drag } = useContext(PathsContext);
  const Cell = header ? "th" : "td";
  return <Cell className={`border border-border bg-muted/50 p-0 ${drag?.kind === kind && drag.id === id ? "opacity-40" : ""}`}>{children}</Cell>;
}

/** The cell with the handle a row is dragged by, to the garbage can of its window. */
function HandleCell({ kind, id }: { kind: Drag["kind"]; id: number }) {
  const label = kind === "volume" ? t.dragVolume : t.dragRow;
  const { grab } = useContext(PathsContext);
  return (
    <HeadCell kind={kind} id={id}>
      <span
        role="button"
        aria-label={label}
        title={label}
        className="flex h-8 w-8 cursor-grab touch-none items-center justify-center text-muted-foreground hover:text-foreground"
        onPointerDown={(e) => grab(e, kind, id)}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical aria-hidden className="size-4" />
      </span>
    </HeadCell>
  );
}

/** The garbage can in the top right of a window, there while a row of its kind is dragged: letting go over it deletes the row. */
function Bin({ kind }: { kind: Drag["kind"] }) {
  const { drag } = useContext(PathsContext);
  if (drag?.kind !== kind) return null;
  return (
    <div data-bin className="absolute top-2 right-2 z-10 size-16 rounded-full bg-black/70">
      <div className={`flex size-full items-center justify-center rounded-full ${drag.bin ? "bg-destructive text-white" : "text-destructive"}`}>
        <Trash2 aria-hidden className="size-8" />
      </div>
    </div>
  );
}

/** A tab next to DMX: the paths made so far as a table, one row each, with a cell for every point. The selected path's row is highlighted and its points show in the scene. */
function Paths() {
  const { paths, selected, add, addPoint, rename, select, deselect, pick } = useContext(PathsContext);
  const { effects } = useContext(EffectsContext);
  const panel = useRef<HTMLDivElement>(null);
  // A click outside this window lets the selected path go.
  useOutside(panel, deselect);
  return (
    <div ref={panel} className="relative size-full">
      <Bin kind="path" />
      {/* A click beside the table lets the selected path go. */}
      <div className="flex size-full flex-col gap-2 overflow-auto p-2" onClick={(e) => e.target === e.currentTarget && deselect()}>
        <Button variant="ghost" size="icon-sm" className="self-start" aria-label={t.addPath} title={t.addPath} onClick={add}>
          <Plus aria-hidden />
        </Button>
        <table className="w-max border-collapse text-sm">
          <tbody>
            {paths.map((p) => {
              const rowSelected = selected?.id === p.id;
              const connections = effects.filter((f) => f.pathId === p.id).length;
              return (
                <tr key={p.id} className={rowSelected ? "bg-sky-500/20" : ""} onClick={() => select(p.id)}>
                  <HandleCell kind="path" id={p.id} />
                  {/* How many effects follow this path; empty while none does. */}
                  <HeadCell kind="path" id={p.id}>
                    <span className="flex h-8 w-12 items-center justify-center gap-1 text-xs font-bold tabular-nums text-muted-foreground">
                      {connections > 0 && (
                        <>
                          <Link2 aria-hidden className="size-4" />
                          {connections}
                        </>
                      )}
                    </span>
                  </HeadCell>
                  <HeadCell kind="path" id={p.id} header>
                    <NameCell name={p.name} taken={(name) => !nameFree(paths, name, p.id)} onRename={(name) => rename(p.id, name)} />
                  </HeadCell>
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

/** A tab next to DMX: the premade volumes, one row each. Selecting one shows it in the scene; its handle is dragged to the volume cell of an effect. */
function Volumes() {
  const { selected, select, deselect } = useContext(VolumeContext);
  // The volume is only shown while this tab is: leaving it lets the volume go.
  const leave = useRef(deselect);
  useEffect(() => {
    leave.current = deselect;
  });
  useEffect(() => () => leave.current(), []);
  const panel = useRef<HTMLDivElement>(null);
  // A click outside this window lets the selected volume go.
  useOutside(panel, deselect);
  return (
    // A click beside the table lets the selected volume go.
    <div ref={panel} className="size-full overflow-auto p-2" onClick={(e) => e.target === e.currentTarget && deselect()}>
      <table className="w-max border-collapse text-sm">
        <tbody>
          {VOLUMES.map((v, i) => (
            <tr key={v} className={selected === v ? "bg-sky-500/20" : ""} onClick={() => select(v)}>
              <HandleCell kind="volume" id={i} />
              <HeadCell kind="volume" id={i} header>
                <span className="flex h-8 w-40 items-center justify-center font-bold">{t.volumeNames[v]}</span>
              </HeadCell>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A tab next to Volumes: the emitters made so far, a card each with its name, duration, colour and curve. */
function Emitters() {
  const { emitters, add, change } = useContext(EmittersContext);
  const { drag, grab } = useContext(PathsContext);
  return (
    <div className="relative size-full">
      <Bin kind="emitter" />
      <div className="flex size-full flex-col gap-2 overflow-auto p-2">
        <Button variant="ghost" size="icon-sm" className="self-start" aria-label={t.addEmitter} title={t.addEmitter} onClick={add}>
          <Plus aria-hidden />
        </Button>
        <div className="flex flex-wrap items-start gap-3">
          {emitters.map((m) => (
            <div key={m.id} className={`flex rounded-lg border bg-card ${drag?.kind === "emitter" && drag.id === m.id ? "opacity-40" : ""}`}>
              {/* The handle the whole emitter is grabbed by, six dots down its left side: it is dragged to the garbage can. */}
              <span
                role="button"
                aria-label={t.dragRow}
                title={t.dragRow}
                className="flex w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-l-lg border-r bg-muted/50 text-muted-foreground hover:text-foreground"
                onPointerDown={(e) => grab(e, "emitter", m.id)}
              >
                <GripVertical aria-hidden className="size-4" />
              </span>
              <div className="flex flex-col gap-2 p-2">
                <div className="flex items-center gap-2">
                  <div className="rounded-md border border-border">
                    <NameCell label={t.emitterName} name={m.name} taken={(name) => !nameFree(emitters, name, m.id)} onRename={(name) => nameFree(emitters, name, m.id) && change(m.id, { name: name.trim() })} />
                  </div>
                  <div className="rounded-md border border-border">
                    <TimeCell time={m.duration} label={t.duration} icon={Timer} onChange={(duration) => change(m.id, { duration })} />
                  </div>
                  <input
                    type="color"
                    aria-label={t.color}
                    title={t.color}
                    className="block h-8 w-10 cursor-pointer rounded-md border border-border bg-transparent p-1"
                    value={m.color}
                    onChange={(ev) => change(m.id, { color: ev.target.value })}
                  />
                </div>
                <CurveEditor value={m.curve} title={t.intensity} duration={m.duration} color={m.color} label={t.curve} icons={CURVE_ICONS} tips={t.curvePoints} onChange={(curve) => change(m.id, { curve })} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A time in seconds (what an effect takes, or how long it fades off), typed over in place, with an icon beside it. What is typed is only kept while it is a time that can be used; it is marked while it isn't, and the time that is kept comes back when the cell is left. */
function TimeCell({ time, label, icon: Icon, onChange }: { time: number; label: string; icon: LucideIcon; onChange: (time: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(time);
  const ok = (text: string) => text.trim() !== "" && Number(text) > 0 && Number(text) <= MAX_TIME;
  const cell = useRef<HTMLDivElement>(null);
  const now = useRef({ time, onChange });
  useEffect(() => {
    now.current = { time, onChange };
  });
  /** The mouse wheel over the cell moves the time by `TIME_STEP`: up raises it. Native, since a React wheel listener can't stop the page from scrolling. */
  useEffect(() => {
    const el = cell.current;
    if (!el) return;
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      // Rounded, so the steps don't add up to 0.30000000000000004.
      const next = Math.round((now.current.time + Math.sign(-ev.deltaY) * TIME_STEP) * 100) / 100;
      if (next > 0 && next <= MAX_TIME && next !== now.current.time) {
        setDraft(null);
        now.current.onChange(next);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  return (
    <div ref={cell} className="flex items-center pl-2 text-muted-foreground">
      <Icon aria-hidden className="size-4 shrink-0" />
      <Input
        className="h-8 w-14 rounded-none border-0 bg-transparent px-1 text-center text-foreground shadow-none dark:bg-transparent"
        type="number"
        min={0}
        max={MAX_TIME}
        step="any"
        aria-label={label}
        title={label}
        aria-invalid={!ok(shown)}
        value={shown}
        onChange={(ev) => {
          setDraft(ev.target.value);
          if (ok(ev.target.value)) onChange(Number(ev.target.value));
        }}
        onBlur={() => setDraft(null)}
      />
    </div>
  );
}

/** The cell of an effect that takes a path or a volume dragged from its tab. While one is dragged every cell of its kind shows it can take it, and the one it is over shows it will. Pressing it shows the tab to drag from. */
function DropCell({ effect, kind, name, onClear }: { effect: number; kind: "path" | "volume"; name?: string; onClear: () => void }) {
  const { drag } = useContext(PathsContext);
  const { show } = useContext(EffectsContext);
  const Icon = kind === "path" ? Route : Box;
  const label = kind === "path" ? t.path : t.volume;
  const hint = kind === "path" ? t.dropPath : t.dropVolume;
  const unlink = kind === "path" ? t.unlinkPath : t.unlinkVolume;
  return (
    <td
      data-drop-effect={effect}
      data-drop-kind={kind}
      className={`border border-border p-0 group relative ${drag?.kind === kind ? (drag.over?.effect === effect && drag.over.kind === kind ? "bg-sky-500/50" : "bg-sky-500/15") : ""}`}
    >
      <button
        type="button"
        aria-label={label}
        title={hint}
        className="flex h-8 w-32 items-center justify-center font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        onClick={() => show(kind === "path" ? "paths" : "volumes")}
      >
        {name ? (
          <span className="flex items-center gap-1.5">
            <Icon aria-hidden className="size-4" />
            {name}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 font-normal text-muted-foreground">
            {label}
            <Import aria-hidden className="size-4" />
          </span>
        )}
      </button>
      {/* Over one that is set: takes it off the effect again. What was taken off stays. */}
      {name && !drag && (
        <button
          type="button"
          aria-label={unlink}
          title={unlink}
          className="absolute top-0 right-0 flex h-8 w-8 items-center justify-center text-destructive opacity-0 outline-none group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/60"
          onClick={onClear}
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      )}
    </td>
  );
}

/** The right half of the page: the effects made so far as a table like the paths, one row each. The path and volume cells take what is dragged from the Paths and Volumes tabs. */
function Effects() {
  const { effects, selected, select, deselect, running, preview, play, stop, add, change } = useContext(EffectsContext);
  const { paths } = useContext(PathsContext);
  const cell = "border border-border p-0";
  return (
    <div className="relative size-full">
      <Bin kind="effect" />
      {/* A click beside the table lets the selected effect go. */}
      <div className="flex size-full flex-col gap-2 overflow-auto p-2" onClick={(ev) => ev.target === ev.currentTarget && deselect()}>
        <Button variant="ghost" size="icon-sm" className="self-start" aria-label={t.add} title={t.add} onClick={add}>
          <Plus aria-hidden />
        </Button>
        <table className="w-max border-collapse text-sm">
          <tbody>
            {effects.map((e) => {
              const path = paths.find((p) => p.id === e.pathId);
              return (
                <tr key={e.id} className={selected === e.id ? "bg-sky-500/20" : ""} onClick={() => select(e.id)}>
                  <HandleCell kind="effect" id={e.id} />
                  <HeadCell kind="effect" id={e.id} header>
                    <NameCell name={e.name} taken={(name) => !nameFree(effects, name, e.id)} onRename={(name) => nameFree(effects, name, e.id) && change(e.id, { name: name.trim() })} />
                  </HeadCell>
                  <DropCell effect={e.id} kind="path" name={path?.name} onClear={() => change(e.id, { pathId: null })} />
                  <DropCell effect={e.id} kind="volume" name={e.volume && t.volumeNames[e.volume]} onClear={() => change(e.id, { volume: undefined })} />
                  <td className={cell}>
                    <TimeCell time={e.time} label={t.time} icon={Timer} onChange={(time) => change(e.id, { time })} />
                  </td>
                  <td className={cell}>
                    <TimeCell time={e.fade} label={t.fade} icon={Hourglass} onChange={(fade) => change(e.id, { fade })} />
                  </td>
                  <td className={cell}>
                    {/* What an emitter shows when the volume hits it. */}
                    <input
                      type="color"
                      aria-label={t.color}
                      title={t.color}
                      className="block h-8 w-10 cursor-pointer border-0 bg-transparent p-1"
                      value={e.color}
                      onChange={(ev) => change(e.id, { color: ev.target.value })}
                    />
                  </td>
                  <td className={cell}>
                    {/* On: the path is cut down to the part between the first and the last emitter, so it starts at the first one. */}
                    <button
                      type="button"
                      aria-pressed={e.trim}
                      aria-label={t.trim}
                      title={t.trim}
                      className={`flex h-8 w-12 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${e.trim ? "bg-sky-500/40 text-foreground" : "text-muted-foreground hover:bg-sky-500/10"}`}
                      onClick={() => change(e.id, { trim: !e.trim })}
                    >
                      <Scissors aria-hidden className="size-4" />
                    </button>
                  </td>
                  <td className={cell}>
                    {/* Pressing goes on to the next: an arrow to a stop runs through once, the loop arrows start again, the arrows both ways go back and forth. */}
                    <button
                      type="button"
                      aria-label={t.modes[e.mode]}
                      title={t.modes[e.mode]}
                      className={`flex h-8 w-14 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${e.mode !== "once" ? "bg-sky-500/40 text-foreground" : "text-muted-foreground hover:bg-sky-500/10"}`}
                      onClick={() => change(e.id, { mode: MODES[(MODES.indexOf(e.mode) + 1) % MODES.length] })}
                    >
                      {e.mode === "once" ? (
                        <ArrowRightToLine aria-hidden className="size-4" />
                      ) : e.mode === "repeat" ? (
                        <Repeat aria-hidden className="size-4" />
                      ) : (
                        <ArrowLeftRight aria-hidden className="size-4" />
                      )}
                    </button>
                  </td>
                  <td className={cell}>
                    {/* Preview shows the effect in the scene only, play drives the lights. Neither stops by itself while it goes on: stop does, and flashes while there is something to stop. None of them selects the row. */}
                    <div className="flex">
                      <button
                        type="button"
                        aria-label={t.preview}
                        title={t.preview}
                        className="flex h-8 w-10 items-center justify-center text-muted-foreground outline-none hover:bg-sky-500/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          preview(e.id);
                        }}
                      >
                        <Eye aria-hidden className="size-4" />
                      </button>
                      {/* Greyed out while the lights are being driven by this effect. */}
                      <button
                        type="button"
                        aria-label={t.play}
                        title={t.play}
                        disabled={running?.id === e.id && running.live}
                        className="flex h-8 w-10 items-center justify-center text-green-500 outline-none hover:bg-green-500/15 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:text-muted-foreground/40"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          play(e.id);
                        }}
                      >
                        <Play aria-hidden className="size-4 fill-current" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.stop}
                        title={t.stop}
                        className={`flex h-8 w-10 items-center justify-center text-red-500 outline-none hover:bg-red-500/15 focus-visible:ring-2 focus-visible:ring-ring/60 ${running?.id === e.id ? "animate-[pulse_0.7s_ease-in-out_infinite] bg-red-500/30" : ""}`}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          if (running?.id === e.id) stop();
                        }}
                      >
                        <Square aria-hidden className="size-4 fill-current" />
                      </button>
                    </div>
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

const components = { faders: Faders, paths: Paths, volumes: Volumes, emitters: Emitters, effects: Effects };

const Fader = memo(function Fader({ channel, function: fn }: { channel: number; function?: ChannelFunction }) {
  // A slider that is off shows what is sent, so it moves with an effect that is running; one that is on shows where it is set.
  const value = useSyncExternalStore(
    onOutput,
    () => shownLevel(channel),
    () => 0,
  );
  const active = useSyncExternalStore(
    onOutput,
    () => isActive(channel),
    () => false,
  );
  const slider = useRef<HTMLDivElement>(null);
  const level = useRef(value);
  useEffect(() => {
    level.current = value;
  }, [value]);
  const change = (next: number) => {
    setLevel(channel, next);
    level.current = next;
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
        onClick={() => setActive(channel, !active)}
      >
        <span aria-hidden className={`h-1.5 w-6 rounded-full ${active ? "bg-signal shadow-[0_0_6px_var(--signal)]" : "bg-black/70"} ${active && value === 0 ? "animate-[left-at-zero_2.4s_ease-in-out_1.5s_infinite] motion-reduce:animate-none" : ""}`} />
        <span aria-hidden className="text-[10px] leading-none font-bold tracking-wider text-zinc-200">
          {t.on}
        </span>
      </button>
    </div>
  );
});
