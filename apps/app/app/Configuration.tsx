"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { DockviewReact, themeDark } from "dockview-react";
import "dockview-react/dist/styles/dockview.css";
import { Trash2 } from "lucide-react";
import { FixtureLocator } from "@app/editor/locator";
import { parseLightsData, type Channel, type LightsData } from "@app/fixtures";
import { parseObjectsData } from "@app/objects";
import { parseTrussData, type TrussData } from "@app/truss";
import { cn } from "@app/ui/lib/utils";
import type { Autosave } from "../lib/autosave.ts";
import { copy } from "../lib/copy.ts";
import { CHANNELS } from "../lib/dmx.ts";
import { lightsOf, type Light } from "../lib/lights.ts";
import { parsePatchData, type PatchData } from "../lib/patch.ts";
import { SIDEBAR_SHARE, Tab, restoreLayout, rememberLayout } from "./Dock";
import { ChannelIcon } from "./ChannelIcon";
import { Dips } from "./Dips";
import { Panel } from "./Panel";

const t = copy.configuration;

const COLUMNS = 32;

type Fixture = Light;

/** What is being dragged, and where the pointer is. `grab` is how many channels into the fixture it was picked up. `bin` is whether the pointer is over the garbage can, where a drop takes the light off its addresses. */
type Drag = { id: string; grab: number; x: number; y: number; over: number | null; bin: boolean };

/** The light the pointer rests on in the list, and where its window goes. */
type Hover = { id: string; left: number; top: number };

type Config = {
  truss: TrussData;
  lights: LightsData;
  fixtures: Fixture[];
  /** The first address of each placed fixture, by fixture id. */
  addresses: Map<string, number>;
  /** The fixture on each address. */
  owners: Map<number, Fixture>;
  drag: Drag | null;
  /** The span the dragged light would take, while it is over the addresses. */
  dropping: { start: number; end: number; fits: boolean } | null;
  hover: Hover | null;
  setHover: (hover: Hover | null) => void;
  pick: (e: ReactPointerEvent, id: string, grab: number) => void;
};

const ConfigContext = createContext<Config | null>(null);

function useConfig(): Config {
  const config = useContext(ConfigContext);
  if (!config) throw new Error("Only inside <Configuration>");
  return config;
}

const addressAt = (x: number, y: number) => {
  const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-address]");
  return cell ? Number(cell.dataset.address) : null;
};

/** Where this browser keeps the layout of this section. */
const LAYOUT = "tn-app:layout:configuration";

const overBin = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("[data-bin]") != null;

/** The window with the 3D view of a light, to the right of its entry in the list. */
const LOCATOR = { width: 320, height: 224 };

/** The window with the channel map of the same light, to the right of the 3D view. */
const CHANNEL_MAP = { width: 280, gap: 8 };
const HOVER_WIDTH = LOCATOR.width + CHANNEL_MAP.gap + CHANNEL_MAP.width;

/** The configuration of a universe: the DMX lights that are placed on the stage, every DMX address, and the
 * DIP switches next to the addresses of the lights that have one. A light dragged onto an address takes its channels from there,
 * and a patched light dropped on the garbage can that covers the list of lights goes back to having no address. */
export function Configuration({ truss, lights, objects, patch }: { truss: Autosave; lights: Autosave; objects: Autosave; patch: Autosave }) {
  const stage = useMemo(
    () => ({ truss: parseTrussData(truss.data()) ?? { pieces: [] }, lights: parseLightsData(lights.data()) ?? { fixtures: [] }, objects: parseObjectsData(objects.data()) ?? { objects: [] } }),
    [truss, lights, objects],
  );

  const fixtures = useMemo(() => lightsOf(stage.lights), [stage]);
  const byId = useMemo(() => new Map(fixtures.map((f) => [f.id, f])), [fixtures]);

  const [addresses, setAddresses] = useState<Map<string, number>>(
    () => new Map((parsePatchData(patch.data())?.fixtures ?? []).filter((p) => byId.has(p.id)).map((p) => [p.id, p.address])),
  );
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  const owners = useMemo(() => {
    const map = new Map<number, Fixture>();
    for (const [id, address] of addresses) {
      const fixture = byId.get(id)!;
      for (let a = address; a < address + fixture.channels; a++) map.set(a, fixture);
    }
    return map;
  }, [addresses, byId]);

  /** Where the fixture would start with the pointer on `over`, and whether it fits there. */
  const fitAt = useCallback(
    (id: string, grab: number, over: number | null) => {
      if (over === null) return null;
      const fixture = byId.get(id)!;
      const start = over - grab;
      const end = start + fixture.channels - 1;
      const fits = start >= 1 && end <= CHANNELS && Array.from({ length: fixture.channels }, (_, i) => owners.get(start + i)).every((o) => !o || o.id === id);
      return { fixture, start, end, fits };
    },
    [byId, owners],
  );

  const save = useCallback(
    (next: Map<string, number>) => {
      setAddresses(next);
      const data: PatchData = { fixtures: [...next].map(([id, address]) => ({ id, address })) };
      patch.change(data);
    },
    [patch],
  );

  const commit = useCallback((id: string, address: number) => save(new Map(addresses).set(id, address)), [addresses, save]);

  /** The light keeps its place on the stage, and has no address. */
  const unassign = useCallback(
    (id: string) => {
      const next = new Map(addresses);
      next.delete(id);
      save(next);
    },
    [addresses, save],
  );

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, over: addressAt(e.clientX, e.clientY), bin: overBin(e.clientX, e.clientY) });
    const stop = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointercancel", stop);
    };
  }, [dragging]);

  // The drop is worked out from where the pointer is let go, not from the last move.
  const picked = drag && { id: drag.id, grab: drag.grab };
  useEffect(() => {
    if (!picked) return;
    const up = (e: PointerEvent) => {
      if (overBin(e.clientX, e.clientY)) {
        unassign(picked.id);
      } else {
        const drop = fitAt(picked.id, picked.grab, addressAt(e.clientX, e.clientY));
        if (drop?.fits) commit(picked.id, drop.start);
      }
      setDrag(null);
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked?.id, picked?.grab, fitAt, commit, unassign]);

  const pick = useCallback((e: ReactPointerEvent, id: string, grab: number) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setHover(null);
    setDrag({ id, grab, x: e.clientX, y: e.clientY, over: addressAt(e.clientX, e.clientY), bin: overBin(e.clientX, e.clientY) });
  }, []);

  const dropping = drag && fitAt(drag.id, drag.grab, drag.over);
  const config = useMemo<Config>(
    () => ({ ...stage, fixtures, addresses, owners, drag, dropping, hover, setHover, pick }),
    [stage, fixtures, addresses, owners, drag, dropping, hover, pick],
  );

  return (
    <ConfigContext.Provider value={config}>
      <div className={cn("isolate min-h-0 flex-1 select-none", dragging && "cursor-grabbing")}>
        <DockviewReact
          theme={themeDark}
          disableDnd
          components={components}
          defaultTabComponent={Tab}
          onReady={({ api }) => {
            restoreLayout(api, LAYOUT, ["matrix", "lights"], (api) => {
              api.addPanel({ id: "matrix", component: "matrix", title: t.matrix });
              api.addPanel({ id: "lights", component: "lights", title: t.lights, position: { direction: "left" }, initialWidth: Math.round(api.width * SIDEBAR_SHARE), minimumWidth: 120 });
            });
            rememberLayout(api, LAYOUT);
          }}
        />
      </div>
      {hover && !drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 flex"
          style={{ left: hover.left, top: hover.top, gap: CHANNEL_MAP.gap, height: LOCATOR.height }}
        >
          <div className="shrink-0 overflow-hidden rounded-lg border bg-card shadow-lg" style={{ width: LOCATOR.width }}>
            <FixtureLocator truss={stage.truss} lights={stage.lights} objects={stage.objects} fixtureId={hover.id} />
          </div>
          <ChannelMap channels={byId.get(hover.id)?.channelList ?? []} address={addresses.get(hover.id)} />
        </div>
      )}
      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg px-3 py-2 text-sm font-bold text-white shadow-lg"
          style={{ left: drag.x, top: drag.y, background: byId.get(drag.id)!.color }}
        >
          {byId.get(drag.id)!.name}
        </div>
      )}
    </ConfigContext.Provider>
  );
}

/** The channels of a light, like the patch screen of a lighting desk: a black screen with a recessed bezel, and for each
 * channel a silver plate with its number in the light, the lamp or icon of what it does, and, once the light is
 * patched, its number among all the DMX channels. */
function ChannelMap({ channels, address }: { channels: Channel[]; address?: number }) {
  return (
    <div className="shrink-0 rounded-lg border bg-black p-2 shadow-lg" style={{ width: CHANNEL_MAP.width }}>
      <ol className="grid h-full grid-cols-3 content-start gap-[2px] overflow-hidden rounded-[3px] border border-zinc-700 bg-black p-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.06)]">
        {channels.map((c, i) => (
          <li key={i} className="flex h-[22px] items-center gap-1 rounded-[1px] border border-black/80 bg-gradient-to-b from-zinc-800 to-zinc-900 pr-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
            <span className="flex h-full w-6 shrink-0 items-center justify-center rounded-[1px] bg-gradient-to-b from-zinc-200 to-zinc-300 text-[10px] leading-none font-bold tabular-nums text-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
              {i + 1}
            </span>
            <ChannelIcon function={c.function} />
            {address !== undefined && <span className="ml-auto text-[10px] leading-none tabular-nums text-zinc-400">{address + i}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** What each panel holds. */
function Lights() {
  const { fixtures, addresses, drag, setHover, pick } = useConfig();
  return (
    <Panel>
      <div className="relative h-full">
        <div className="flex h-full flex-col gap-2 overflow-y-auto bg-card p-2">
          {fixtures.map((f) => {
            const address = addresses.get(f.id);
            return (
              <div
                key={f.id}
                className={cn("flex cursor-grab touch-none items-center gap-2 rounded-lg border bg-background px-3 py-2", drag?.id === f.id && "opacity-40")}
                onPointerDown={(e) => pick(e, f.id, 0)}
                onPointerEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHover({
                    id: f.id,
                    left: Math.min(rect.right + 8, window.innerWidth - HOVER_WIDTH - 8),
                    top: Math.max(8, Math.min(rect.top, window.innerHeight - LOCATOR.height - 8)),
                  });
                }}
                onPointerLeave={() => setHover(null)}
              >
                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: f.color }} />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                {address !== undefined && (
                  <>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {address}–{address + f.channels - 1}
                    </span>
                    <Dips address={address} className="shrink-0" />
                  </>
                )}
              </div>
            );
          })}
        </div>
        {drag && addresses.has(drag.id) && (
          <div data-bin className="absolute inset-0 z-10 flex items-center justify-center bg-black/70">
            <div className={cn("flex size-16 items-center justify-center rounded-full", drag.bin ? "bg-destructive text-white" : "text-destructive")}>
              <Trash2 aria-hidden className="size-8" />
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

/** One piece of a fixture's span: the part of it that lies in one row of the matrix. */
type Segment = { fixture: Fixture; row: number; column: number; length: number };

const segmentsOf = (fixture: Fixture, address: number): Segment[] => {
  const segments: Segment[] = [];
  for (let a = address; a < address + fixture.channels; ) {
    const column = (a - 1) % COLUMNS;
    const length = Math.min(COLUMNS - column, address + fixture.channels - a);
    segments.push({ fixture, row: Math.floor((a - 1) / COLUMNS), column, length });
    a += length;
  }
  return segments;
};

function Matrix() {
  const { addresses, owners, drag, dropping: target, pick, fixtures } = useConfig();
  /** The name is written on the longest piece of each light. */
  const labelled = useMemo(
    () =>
      fixtures.flatMap((f) => {
        const address = addresses.get(f.id);
        return address === undefined ? [] : [segmentsOf(f, address).reduce((best, s) => (s.length > best.length ? s : best))];
      }),
    [fixtures, addresses],
  );
  return (
    <Panel>
      {/* Like the address view of a lighting desk: a black screen, a recessed bezel round it, and a flat cell for every address. */}
      <div className="h-full overflow-auto bg-black p-3">
        <div
          className="relative grid min-w-[56rem] gap-[2px] rounded-[3px] border border-zinc-700 bg-black p-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.06)]"
          style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: CHANNELS }, (_, i) => {
            const address = i + 1;
            const owner = owners.get(address);
            const first = owner !== undefined && addresses.get(owner.id) === address;
            const previewed = target !== null && address >= target.start && address <= target.end;
            return (
              <div
                key={address}
                data-address={address}
                className={cn(
                  "relative flex h-11 items-end justify-center rounded-[1px] border border-black/80 pb-1 text-[11px] leading-none font-medium tracking-tight tabular-nums",
                  owner
                    ? "cursor-grab touch-none text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(0,0,0,0.35)]"
                    : "bg-gradient-to-b from-zinc-800 to-zinc-900 text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]",
                  first && "border-l-2 border-l-white/80",
                  owner && drag?.id === owner.id && "opacity-40",
                  previewed && "z-20 brightness-150",
                  previewed && (target.fits ? "outline-2 -outline-offset-2 outline-signal" : "outline-2 -outline-offset-2 outline-destructive"),
                )}
                style={{
                  gridColumn: (i % COLUMNS) + 1,
                  gridRow: Math.floor(i / COLUMNS) + 1,
                  ...(owner && { background: `linear-gradient(to bottom, color-mix(in srgb, ${owner.color}, white 22%), ${owner.color} 70%)` }),
                }}
                onPointerDown={owner ? (e) => pick(e, owner.id, address - addresses.get(owner.id)!) : undefined}
              >
                {address}
              </div>
            );
          })}
          {labelled.map((s) => (
            <div
              key={s.fixture.id}
              aria-hidden
              className={cn("pointer-events-none z-10 truncate px-1.5 pt-1 text-[11px] leading-none font-bold tracking-wide text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.7)]", drag?.id === s.fixture.id && "opacity-40")}
              style={{ gridColumn: `${s.column + 1} / span ${s.length}`, gridRow: s.row + 1 }}
            >
              {s.fixture.name}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

const components = { lights: Lights, matrix: Matrix };
