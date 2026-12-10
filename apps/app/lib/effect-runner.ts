// The effect that is running, for the whole app: it goes on whichever section is open. It is worked out on every tick of
// a DMX output, from the clock, never from frames: each time it is asked, it says what its lights show at that moment, and
// that is written to the DMX channels the lights are patched on. A live effect writes to the live output, which goes to
// the lights. A preview writes to an output of its own, made for that run and let go of when it ends, so it never touches
// the live one. The 3D view shows the levels of whichever output the effect writes to.

import type { EffectSim } from "@app/editor/effect-sim";
import { CHANNELS, createDmx, dmx as live, type Dmx } from "./dmx.ts";
import type { PatchData } from "./patch.ts";

/** The effect that runs: which one (`id`), whether the lights are really driven, what it was made from (`key`), when it began (`performance.now()`), its sim, and the output it writes to (the live one, or the preview's own). */
export type Running = { id: number; live: boolean; key: string; start: number; sim: EffectSim; dmx: Dmx };

let running: Running | null = null;
let untick: (() => void) | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const effectRunner = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** The effect that runs, or null. The same object until it changes. */
  get: () => running,
  /** Starts an effect from the beginning, in place of the one that runs. `patch` is where the lights are. */
  start(next: Omit<Running, "start" | "dmx">, patch: PatchData | null) {
    effectRunner.stop();
    const dmx = next.live ? live : createDmx();
    const run: Running = { ...next, start: performance.now(), dmx };
    running = run;
    // Where each light's channels are on the DMX channels.
    const lit = run.sim.levels(0);
    const places = (patch?.fixtures ?? []).filter(({ id }) => id in lit);
    const write = () => {
      const t = (performance.now() - run.start) / 1000;
      const levels = run.sim.levels(t);
      for (const { id, address } of places) {
        const channels = levels[id];
        for (let i = 0; i < channels.length && address + i <= CHANNELS; i++) dmx.setEffectLevel(address + i, channels[i]);
      }
      // A live effect that goes once is over when it has gone its way and its lights have faded off. A preview stays where it ended, until it is stopped.
      if (run.live && t >= run.sim.endsAt && running === run) effectRunner.stop();
    };
    untick = dmx.onTick(write);
    if (!run.live) dmx.start();
    notify();
  },
  /** Stops what runs. What a live one lit goes dark, except on channels whose slider is on. A preview's output is let go of. */
  stop() {
    untick?.();
    untick = undefined;
    if (!running) return;
    if (running.live) running.dmx.clearEffect();
    else running.dmx.stop();
    running = null;
    notify();
  },
};
