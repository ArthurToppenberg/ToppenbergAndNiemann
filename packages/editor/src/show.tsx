"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@app/ui/lib/utils";
import type { LightsData } from "@app/fixtures";
import type { TrussData } from "@app/truss";
import type { MountedShow } from "./show-engine";

/**
 * The whole stage in 3D, to look at while programming the lights: read-only, only the camera moves. The lights
 * throw beams through haze, in the colours `levels` give them: the level (0-255) of each channel of each placed
 * light, in the order of its profile, by the light's id. A light that isn't in it is dark.
 * `covered` is how much of the bottom of the view something else is laid over, from 0 to 1.
 * Fills its container. Rebuilt whenever `truss`, `lights` or `covered` change, so pass the same objects between
 * renders. three.js is fetched after mount; if WebGL fails the div stays empty.
 */
export function StageShow({ truss, lights, levels, covered, className }: { truss: TrussData; lights: LightsData; levels: Record<string, number[]>; covered?: number; className?: string }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const mounted = useRef<MountedShow | null>(null);
  const levelsNow = useRef(levels);

  useEffect(() => {
    if (!host) return;
    let cancelled = false;
    import("./show-engine")
      .then(({ mountShow }) => {
        if (cancelled) return;
        mounted.current = mountShow(host, truss, lights, covered);
        mounted.current.setLevels(levelsNow.current);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      mounted.current?.dispose();
      mounted.current = null;
    };
  }, [host, truss, lights, covered]);

  useEffect(() => {
    levelsNow.current = levels;
    mounted.current?.setLevels(levels);
  }, [levels]);

  return (
    <div className={cn("relative size-full min-h-0 min-w-0 overflow-hidden", className)}>
      <div ref={setHost} className="absolute inset-0" />
    </div>
  );
}
