"use client";

import { useSyncExternalStore } from "react";
import { Activity } from "lucide-react";
import { copy } from "../lib/copy.ts";
import { dmxHelper } from "../lib/dmx.ts";

/** How fast the DMX frames really go out, as the helper counts them, pulsing on every report. Nothing
 * while the helper isn't sending. */
export function Heartbeat() {
  const status = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.get, () => "missing" as const);
  const rate = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.getRate, () => null);
  const beat = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.getBeat, () => 0);
  if (status !== "ready" || rate === null) return null;
  return (
    <p className="ml-auto flex items-center gap-1.5 pr-1 text-xs tabular-nums text-muted-foreground">
      {/* Keyed by the beat, so the animation starts over each time. */}
      <Activity key={beat} aria-hidden className="size-4 text-signal [animation:heartbeat_0.6s_ease-out]" />
      {rate} {copy.hardware.hz}
    </p>
  );
}
