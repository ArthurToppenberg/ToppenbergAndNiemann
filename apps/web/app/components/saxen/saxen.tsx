"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Footprints, Info, X } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { cn } from "@app/ui/lib/utils";
import type {
  MountedSaxen,
  SaxenOptions,
  SaxenPlan,
  SaxenSceneLabels,
  SaxenStats,
  SaxenView,
} from "./saxen-engine";

const VIEW_ORDER: SaxenView[] = ["overview", "top", "dj", "bar", "pool", "walk"];
const PLAN_ORDER: SaxenPlan[] = ["original", "annotated", "none"];

/** The colour each kind of thing has in the model. */
const LEGEND = [
  { key: "seats", colour: "#3f7d55" },
  { key: "tables", colour: "#cfa760" },
  { key: "danceFloor", colour: "#2a2a33" },
  { key: "bar", colour: "#5b3b25" },
  { key: "dj", colour: "#17171a" },
  { key: "pool", colour: "#1c7a50" },
] as const;

const TOGGLES = ["party", "lowWalls", "labels", "cueSpace"] as const;

/** The on-screen arrows shown while walking, placed in a 3 × 2 grid. */
const PAD = [
  { code: "KeyW", way: "forward", Icon: ArrowUp, place: "col-start-2" },
  { code: "KeyA", way: "left", Icon: ArrowLeft, place: "col-start-1" },
  { code: "KeyS", way: "back", Icon: ArrowDown, place: "col-start-2" },
  { code: "KeyD", way: "right", Icon: ArrowRight, place: "col-start-3" },
] as const;

const START: SaxenOptions = { party: false, lowWalls: false, labels: true, cueSpace: false, plan: "original", xray: false };

const SURFACE = "bg-card/90 shadow-lg backdrop-blur";

/** All the viewer's copy. Plain strings, so it can come from a server component. */
export type SaxenLabels = {
  name: string;
  place: string;
  info: string;
  close: string;
  stats: { totalArea: string; danceArea: string; seats: string };
  legend: Record<(typeof LEGEND)[number]["key"], string>;
  options: Record<(typeof TOGGLES)[number] | "xray", string>;
  plan: string;
  plans: Record<SaxenPlan, string>;
  note: string;
  views: Record<SaxenView, string>;
  pad: Record<(typeof PAD)[number]["way"], string>;
  scene: SaxenSceneLabels;
  failed: string;
};

/**
 * The 3D model of Saxen, covering the whole window: the model, an info panel with the display options,
 * and the camera positions along the bottom. three.js is fetched after mount.
 */
export function SaxenViewer({ labels, plans }: { labels: SaxenLabels; plans: Record<Exclude<SaxenPlan, "none">, string> }) {
  const host = useRef<HTMLDivElement>(null);
  const saxen = useRef<MountedSaxen>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [stats, setStats] = useState<SaxenStats>();
  const [options, setOptions] = useState(START);
  const [view, setView] = useState<SaxenView | null>("overview");
  // Until the visitor opens or closes it, the panel is open on wide screens and closed on narrow ones.
  const [panel, setPanel] = useState<boolean | null>(null);
  const walking = view === "walk";

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    import("./saxen-engine")
      .then(({ mountSaxen }) => {
        if (cancelled) return;
        saxen.current = mountSaxen(el, { plans, labels: labels.scene, onView: setView });
        setStats(saxen.current.stats);
        setView("overview");
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
    // The page underneath must not scroll, nor keep room for a scrollbar beside the model.
    const root = document.documentElement;
    const { overflow, scrollbarGutter } = root.style;
    root.style.overflow = "hidden";
    root.style.scrollbarGutter = "auto";
    return () => {
      cancelled = true;
      saxen.current?.dispose();
      saxen.current = null;
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
      setStatus("loading");
    };
  }, [labels, plans]);

  useEffect(() => {
    if (status === "ready") saxen.current?.apply(options);
  }, [options, status]);

  const set = (change: Partial<SaxenOptions>) => setOptions((o) => ({ ...o, ...change }));
  const checkbox = (key: (typeof TOGGLES)[number] | "xray") => (
    <label key={key} className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={options[key]}
        onChange={(e) => set({ [key]: e.target.checked })}
      />
      {labels.options[key]}
    </label>
  );

  return (
    <main className="fixed inset-0 z-[60] overflow-hidden bg-background font-display">
      {/* Isolated: the name tags get z-indexes of their own, which must stay under the panels. */}
      <div ref={host} className="absolute inset-0 isolate select-none" />

      <Button
        variant="ghost"
        size="sm"
        className={cn("absolute left-3 top-3", SURFACE, panel === true && "hidden", panel === null && "min-[700px]:hidden")}
        onClick={() => setPanel(true)}
      >
        <Info className="size-4" aria-hidden />
        {labels.info}
      </Button>

      <aside
        className={cn(
          "absolute left-3 top-3 max-h-[calc(100%-6rem)] w-72 max-w-[calc(100%-1.5rem)] overflow-y-auto overscroll-contain p-4",
          SURFACE,
          panel === false && "hidden",
          panel === null && "hidden min-[700px]:block",
        )}
      >
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-2 top-2 w-9 px-0"
          aria-label={labels.close}
          onClick={() => setPanel(false)}
        >
          <X className="size-4" aria-hidden />
        </Button>
        <h1 className="text-2xl font-bold">{labels.name}</h1>
        <p className="text-sm text-muted-foreground">{labels.place}</p>

        <dl className="my-4 grid grid-cols-3 gap-1.5 text-center">
          {(["totalArea", "danceArea", "seats"] as const).map((key) => (
            <div key={key} className="flex flex-col-reverse bg-secondary px-1 py-2">
              <dt className="text-xs text-muted-foreground">{labels.stats[key]}</dt>
              <dd className="font-bold">{stats ? `≈ ${stats[key]}${key === "seats" ? "" : " m²"}` : "–"}</dd>
            </div>
          ))}
        </dl>

        <ul className="mb-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
          {LEGEND.map(({ key, colour }) => (
            <li key={key} className="flex items-center gap-2">
              <span className="size-3 shrink-0 border border-foreground/30" style={{ background: colour }} aria-hidden />
              {labels.legend[key]}
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2 border-t border-border pt-3 text-sm">
          {TOGGLES.map(checkbox)}
          <label className="flex flex-col gap-1">
            {labels.plan}
            <select
              className="border border-border bg-secondary px-2 py-1.5"
              value={options.plan}
              onChange={(e) => set({ plan: e.target.value as SaxenPlan })}
            >
              {PLAN_ORDER.map((plan) => (
                <option key={plan} value={plan}>
                  {labels.plans[plan]}
                </option>
              ))}
            </select>
          </label>
          {checkbox("xray")}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{labels.note}</p>
      </aside>

      {walking && (
        <div className="absolute bottom-32 right-4 grid grid-cols-3 gap-1 sm:bottom-24">
          {PAD.map(({ code, way, Icon, place }) => (
            <Button
              key={code}
              variant="ghost"
              aria-label={labels.pad[way]}
              className={cn("size-11 touch-none select-none px-0", SURFACE, place)}
              onPointerDown={(e) => {
                e.preventDefault();
                saxen.current?.move(code, true);
              }}
              onPointerUp={() => saxen.current?.move(code, false)}
              onPointerLeave={() => saxen.current?.move(code, false)}
              onPointerCancel={() => saxen.current?.move(code, false)}
            >
              <Icon className="size-5" aria-hidden />
            </Button>
          ))}
        </div>
      )}

      <nav className={cn("absolute bottom-4 left-1/2 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap justify-center gap-1.5 p-1.5", SURFACE)}>
        {VIEW_ORDER.map((id) => (
          <Button
            key={id}
            variant={view === id ? "default" : "ghost"}
            size="sm"
            aria-pressed={view === id}
            disabled={status !== "ready"}
            onClick={() => saxen.current?.show(id)}
          >
            {id === "walk" && <Footprints className="size-4" aria-hidden />}
            {labels.views[id]}
          </Button>
        ))}
      </nav>

      {status === "failed" && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center">{labels.failed}</p>
      )}
    </main>
  );
}
