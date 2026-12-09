// The effect that is running, for the whole app: it goes on whichever section is open. A live effect is worked out
// on a timer of its own, from the clock, never from frames: each time it is asked, it says what its lights show
// at that moment, and that is written to the DMX channels the lights are patched on. A preview is only noted
// here: the 3D view draws it, from the same sim and the same start.

import type { EffectSim } from "@app/editor/effect-sim";
import { CHANNELS, clearEffect, sendEffect, setEffectLevel } from "./dmx.ts";
import type { PatchData } from "./patch.ts";

/** How often a live effect is written to the channels, in ms. The helper sends about 40 frames a second. */
const STEP_MS = 10;

/** The effect that runs: which one (`id`), whether the lights are really driven, what it was made from (`key`), when it began (`performance.now()`) and its sim. */
export type Running = { id: number; live: boolean; key: string; start: number; sim: EffectSim };

let running: Running | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export const effectRunner = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** The effect that runs, or null. The same object until it changes. */
  get: () => running,
  /** Starts an effect from the beginning, in place of the one that runs. `patch` is where the lights are, for a live one. */
  start(next: Omit<Running, "start">, patch: PatchData | null) {
    effectRunner.stop();
    const run: Running = { ...next, start: performance.now() };
    running = run;
    if (run.live) {
      // Where each light's channels are on the DMX channels.
      const lit = run.sim.levels(0);
      const places = (patch?.fixtures ?? []).filter(({ id }) => id in lit);
      const write = () => {
        const t = (performance.now() - run.start) / 1000;
        const levels = run.sim.levels(t);
        for (const { id, address } of places) {
          const channels = levels[id];
          for (let i = 0; i < channels.length && address + i <= CHANNELS; i++) setEffectLevel(address + i, channels[i]);
        }
        sendEffect();
        // A live effect that goes once is over when it has gone its way and its lights have faded off.
        if (t >= run.sim.endsAt && running === run) effectRunner.stop();
      };
      timer = setInterval(write, STEP_MS);
      write();
    }
    notify();
  },
  /** Stops what runs. What a live one lit goes dark; the faders are as they were. */
  stop() {
    clearInterval(timer);
    timer = undefined;
    if (!running) return;
    if (running.live) clearEffect();
    running = null;
    notify();
  },
};
