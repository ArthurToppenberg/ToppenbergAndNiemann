"use client";

import { useEffect, useState } from "react";
import { cn } from "@app/ui/lib/utils";
import type { LightsData } from "@app/fixtures";
import type { ObjectsData } from "@app/objects";
import type { TrussData } from "@app/truss";

/**
 * The whole stage in 3D, read-only, with the light `fixtureId` (an `id` in `lights.fixtures`) highlighted.
 * Fills its container. Rebuilt whenever one of its props changes, so pass the same `truss`, `lights` and `objects`
 * objects between renders. three.js is fetched after mount; if WebGL fails the div stays empty.
 */
export function FixtureLocator({ truss, lights, objects, fixtureId, className }: { truss: TrussData; lights: LightsData; objects: ObjectsData; fixtureId: string; className?: string }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!host) return;
    let cancelled = false;
    let mounted: { dispose: () => void } | null = null;
    import("./locator-engine")
      .then(({ mountLocator }) => {
        if (!cancelled) mounted = mountLocator(host, truss, lights, objects, fixtureId);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      mounted?.dispose();
    };
  }, [host, truss, lights, objects, fixtureId]);

  return (
    <div className={cn("relative size-full min-h-0 min-w-0 overflow-hidden", className)}>
      <div ref={setHost} className="absolute inset-0" />
    </div>
  );
}
