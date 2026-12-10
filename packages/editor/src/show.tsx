"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@app/ui/components/logo";
import { cn } from "@app/ui/lib/utils";
import type { LightsData } from "@app/fixtures";
import type { ObjectsData } from "@app/objects";
import type { TrussData } from "@app/truss";
import type { EffectShow, MountedShow, Nodes, Point, VolumeKind } from "./show-engine";

export type { EffectShow, Nodes, Point, VolumeKind };

/** What the lights send, by the light's id: asked for, and told about whenever it changes. The stage draws from it directly, so a change doesn't pass through React. */
export type LevelsSource = {
  get: () => Record<string, number[]>;
  subscribe: (listener: () => void) => () => void;
};

/**
 * The whole stage in 3D, to look at while programming the lights: read-only, only the camera moves. The lights
 * throw beams through haze, in the colours `levels` give them: the level (0-255) of each channel of each placed
 * light, in the order of its profile, by the light's id. A light that isn't in it is dark. It is a source, drawn from on every change it
 * tells of, so pass the same one between renders; a different one is drawn from at once.
 * `covered` is how much of the bottom of the view something else is laid over, from 0 to 1.
 * Fills its container. Rebuilt whenever `truss`, `lights`, `objects` or `covered` change, so pass the same objects between
 * renders. `nodes` are the points of a path to move about (null: none, and the stage as usual): the haze and glow are off while
 * there are, the one that is `active` has X Y Z arrows, and `onNodeMove` is told where it is put. They are set again only when `key`,
 * the number of points or `active` change, so the positions can follow the drag.
 * `volume` is a premade volume to show in the scene, if any. `effect` is one to play: it is played again from the start whenever its `key` changes.
 * three.js is fetched after mount, with the logo shown until the stage is up; if WebGL fails the div stays empty.
 */
export function StageShow({
  truss,
  lights,
  objects,
  levels,
  covered,
  nodes,
  onNodeMove,
  volume,
  effect,
  className,
}: {
  truss: TrussData;
  lights: LightsData;
  objects: ObjectsData;
  levels: LevelsSource;
  covered?: number;
  nodes?: (Nodes & { key: string }) | null;
  onNodeMove?: (index: number, at: Point) => void;
  volume?: VolumeKind | null;
  effect?: (EffectShow & { key: string }) | null;
  className?: string;
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const mounted = useRef<MountedShow | null>(null);
  const levelsNow = useRef(levels);
  levelsNow.current = levels;
  const nodesNow = useRef(nodes);
  nodesNow.current = nodes;
  const effectNow = useRef(effect);
  effectNow.current = effect;
  const moveNow = useRef(onNodeMove);
  moveNow.current = onNodeMove;
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    if (!host) return;
    let cancelled = false;
    import("./show-engine")
      .then(({ mountShow }) => {
        if (cancelled) return;
        mounted.current = mountShow(host, truss, lights, objects, covered, { onNodeMove: (index, at) => moveNow.current?.(index, at) });
        mounted.current.setLevels(levelsNow.current.get());
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
    return () => {
      cancelled = true;
      mounted.current?.dispose();
      mounted.current = null;
      setStatus("loading");
    };
  }, [host, truss, lights, objects, covered]);

  useEffect(() => {
    if (status !== "ready") return;
    // Drawn from an animation frame, not inside the DMX tick that tells of the change: a failure in drawing must never stop the output, and several changes before a frame are drawn once.
    let frame = 0;
    const show = () => mounted.current?.setLevels(levels.get());
    const later = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        show();
      });
    };
    show();
    const stop = levels.subscribe(later);
    return () => {
      stop();
      cancelAnimationFrame(frame);
    };
  }, [status, levels]);

  useEffect(() => {
    if (status === "ready") mounted.current?.setVolume(volume ?? null);
  }, [status, volume]);

  const effectKey = effect?.key;
  useEffect(() => {
    if (status === "ready") mounted.current?.setEffect(effectNow.current ?? null);
  }, [status, effectKey]);

  const nodesKey = nodes?.key;
  const nodesActive = nodes?.active;
  const nodesCount = nodes?.points.length;
  useEffect(() => {
    if (status === "ready") mounted.current?.setNodes(nodesNow.current ?? null);
  }, [status, nodesKey, nodesActive, nodesCount]);

  return (
    <div className={cn("relative size-full min-h-0 min-w-0 overflow-hidden", className)}>
      <div ref={setHost} className="absolute inset-0" />
      {status === "loading" && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: `${(1 - (covered ?? 0)) * 100}%` }}>
          <Logo />
        </div>
      )}
    </div>
  );
}
