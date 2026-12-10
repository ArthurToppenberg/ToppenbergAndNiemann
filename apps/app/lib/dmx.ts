// The DMX output. The OpenDMX dongle has no DMX chip, so a browser can't drive it: a small program on
// this computer (apps/dmx-helper, Windows) makes the signal. This talks to it over a WebSocket on
// 127.0.0.1: the channel levels go in as one binary message (byte n is channel n+1, channels past the
// end are 0), and it answers {"dongle":true|false}. Levels and switches belong to this browser, not to
// a universe: not autosaved.

/** A universe has 512 channels. */
export const CHANNELS = 512;

const HELPER_PORT = 5336;
/** How often the page looks for the helper again while it isn't there. */
const RETRY_MS = 3000;
/** The helper reports its frame rate every second: with none for this long, it is not shown any more. */
const STALE_MS = 3000;

/** The helper is pinned to a tag, so a later push can't change what runs on the PC. When the helper
 * changes: tag it again (dmx-helper-v2 ...), and change the tag here and in install.ps1. */
const HELPER_TAG = "dmx-helper-v2";
const REPO = "ArthurToppenberg/ToppenbergAndNiemann";
const TAG = /^dmx-helper-v(\d+)$/;
const raw = (tag: string) => `https://raw.githubusercontent.com/${REPO}/${tag}/apps/dmx-helper`;
/** The helper's script, to download. */
export const HELPER_SCRIPT = `${raw(HELPER_TAG)}/dmx-helper.ps1`;
/** Installs the helper (the version of a tag) so it starts at login. Run again, it updates. */
export const helperCommand = (tag: string) => `irm ${raw(tag)}/install.ps1 | iex`;
export const HELPER_COMMAND = helperCommand(HELPER_TAG);

/** The frame rate of the helper's dongle when it says none, and the range of what it says that is believed. */
const DEFAULT_HZ = 33;
const MIN_HZ = 20;
const MAX_HZ = 60;

type Options = {
  /** Gets every frame that goes out: the levels of channel 1 up to the last that isn't 0. Without it, nothing goes anywhere, and only `getLevel` and `onLevels` see what is sent. */
  send?: (frame: Uint8Array) => void;
  /** The frame rate to tick at, if it is known. */
  hz?: () => number | null;
};

/**
 * One DMX output: 512 channels, written by sliders and by effects, and sent on a tick. The live one (`dmx`) goes to the helper and so to the
 * lights. A preview makes one of its own for a single run, which goes nowhere and is let go of after, so it can't touch the live one.
 */
export function createDmx({ send: out, hz }: Options = {}) {
  /** What each channel sends, 0-255. An effect writes it; a channel whose slider is on has it put back from the slider on every tick. */
  const levels = new Uint8Array(CHANNELS);
  /** Where each slider is set, 0-255. Only a channel that is on sends it. */
  const held = new Uint8Array(CHANNELS);
  /** What the last tick found `levels` to be, which is what it sent. */
  const last = new Uint8Array(CHANNELS);
  /** The channels the running effect is lighting right now (it last wrote them above 0). Only these are ever set to 0 by an effect. */
  const touched = new Uint8Array(CHANNELS);
  /** A channel whose slider is off. The slider of a channel that is on sends its position every tick; one that is off only shows what is sent. All start off. */
  const off = new Uint8Array(CHANNELS).fill(1);

  const writers = new Set<() => void>();
  const levelListeners = new Set<() => void>();
  const outputListeners = new Set<() => void>();
  const changed = () => levelListeners.forEach((listener) => listener());
  const outputChanged = () => outputListeners.forEach((listener) => listener());

  /** Hands out what was sent, up to the last channel that isn't 0. */
  const frame = () => {
    let length = 1;
    for (let i = 0; i < CHANNELS; i++) if (last[i]) length = i + 1;
    out?.(last.slice(0, length));
  };

  /** One tick: the effects write, every channel whose slider is on is put back from the slider, and what changed is sent, as one message. */
  const tick = () => {
    writers.forEach((write) => write());
    let moved = false;
    for (let i = 0; i < CHANNELS; i++) {
      if (!off[i]) levels[i] = held[i];
      if (levels[i] !== last[i]) {
        last[i] = levels[i];
        moved = true;
      }
    }
    if (!moved) return;
    frame();
    changed();
    outputChanged();
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  let ticking = false;

  return {
    /** What is sent on a channel: what the last tick sent. */
    getLevel: (channel: number) => last[channel - 1],
    /** What a slider shows: where it is set while it is on, else what is sent. */
    shownLevel: (channel: number) => (off[channel - 1] ? last[channel - 1] : held[channel - 1]),
    isActive: (channel: number) => !off[channel - 1],

    /** Sets a slider, which switches its channel on. It is sent with the next tick. */
    setLevel(channel: number, value: number) {
      held[channel - 1] = value;
      off[channel - 1] = 0;
      outputChanged();
    },
    /** Switches a slider on, where its channel is now, or off. Switched off, the channel stays as it is until something else writes it. */
    setActive(channel: number, active: boolean) {
      const i = channel - 1;
      if (active && off[i]) held[i] = levels[i];
      if (!active && !off[i]) levels[i] = held[i];
      off[i] = active ? 0 : 1;
      outputChanged();
    },

    /** Sets a channel for an effect. It is sent with the next tick, unless the channel's slider is on. An effect writes only what it lights: a 0 for a channel it isn't lighting is ignored, so it never clears what something else has set. A 0 for one it was lighting turns it off. */
    setEffectLevel(channel: number, value: number) {
      const i = channel - 1;
      if (value === 0 && !touched[i]) return;
      levels[i] = value;
      touched[i] = value > 0 ? 1 : 0;
    },
    /** The effect is over: the channels it was lighting go to 0, and nothing else. A channel whose slider is on is put back at the next tick. */
    clearEffect() {
      for (let i = 0; i < CHANNELS; i++) {
        if (touched[i]) levels[i] = 0;
        touched[i] = 0;
      }
    },
    /** Calls `write` at the start of every tick, to write the channels. Returns how to stop. */
    onTick(write: () => void) {
      writers.add(write);
      return () => void writers.delete(write);
    },

    /** Calls `listener` whenever what is sent changes, whoever changed it. The 3D view draws from this. Returns how to stop. */
    onLevels(listener: () => void) {
      levelListeners.add(listener);
      return () => void levelListeners.delete(listener);
    },
    /** Calls `listener` whenever what is sent or a slider's switch changes. Returns how to stop. */
    onOutput(listener: () => void) {
      outputListeners.add(listener);
      return () => void outputListeners.delete(listener);
    },

    /** Hands out what was last sent again, for a helper that has just connected. */
    resend: frame,
    /** Ticks at the frame rate it is given, else 33 a second; waits out what a tick took, and doesn't rush to catch up. */
    start() {
      if (ticking) return;
      ticking = true;
      let next = performance.now();
      const loop = () => {
        tick();
        const rate = hz?.() ?? null;
        const now = performance.now();
        next = Math.max(next + 1000 / (rate !== null && rate >= MIN_HZ && rate <= MAX_HZ ? rate : DEFAULT_HZ), now);
        timer = setTimeout(loop, next - now);
      };
      loop();
    },
    /** Stops ticking, for good: what is sent stays as it is. */
    stop() {
      ticking = false;
      clearTimeout(timer);
    },
  };
}

/** One DMX output. */
export type Dmx = ReturnType<typeof createDmx>;

/** missing: no helper answers. nodongle: the helper runs but has no dongle. ready: it is sending. */
export type HelperStatus = "missing" | "nodongle" | "ready";

let status: HelperStatus = "missing";
let update: string | null = null;
/** Frames per second the helper really sends, as it last said. null when it says none. */
let rate: number | null = null;
/** Counts the reports, so the page can pulse on each. */
let beat = 0;
let stale: ReturnType<typeof setTimeout> | undefined;
let checked = false;
let socket: WebSocket | null = null;
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const change = (next: HelperStatus) => {
  if (next === status) return;
  status = next;
  notify();
};

/** Looks up the newest dmx-helper-v<N> tag on GitHub, and keeps it as `update` if it is newer than the helper's. */
async function checkForUpdate(installed: string) {
  const have = TAG.exec(installed);
  if (checked || !have) return; // A helper that was started by hand has no version.
  try {
    const response = await fetch(`https://api.github.com/repos/${REPO}/git/matching-refs/tags/dmx-helper-v`);
    const refs: { ref: string }[] = await response.json();
    const numbers = refs
      .map((r) => TAG.exec(r.ref.replace("refs/tags/", ""))?.[1])
      .filter((n) => n !== undefined)
      .map(Number);
    checked = true;
    const latest = Math.max(0, ...numbers);
    if (latest > Number(have[1])) {
      update = `dmx-helper-v${latest}`;
      notify();
    }
  } catch {
    // Offline or rate limited: no suggestion, and it tries again at the next connection.
  }
}

/** Hands the helper a frame, if it is there. */
function sendFrame(frame: Uint8Array) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(frame);
}

/** The live output: what goes to the helper, and so to the lights, and what the 3D view shows. */
export const dmx = createDmx({ send: sendFrame, hz: () => rate });
export const { isActive, shownLevel, setLevel, setActive, onOutput } = dmx;

function connect() {
  const ws = new WebSocket(`ws://127.0.0.1:${HELPER_PORT}/`);
  socket = ws;
  ws.onopen = () => {
    change("nodongle"); // The helper says right away whether it has the dongle.
    dmx.resend();
  };
  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(String(event.data));
      change(message.dongle ? "ready" : "nodongle");
      // A helper from before v2 says no rate; -1 is "not measured yet".
      if (typeof message.rate === "number" && message.rate >= 0) {
        rate = message.rate;
        beat++;
        clearTimeout(stale);
        stale = setTimeout(() => {
          rate = null;
          notify();
        }, STALE_MS);
        notify();
      }
      // A helper from before versions existed says none at all: older than v1. One started by hand says "".
      void checkForUpdate(typeof message.version === "string" ? message.version : "dmx-helper-v0");
    } catch {
      // Not something the helper says.
    }
  };
  ws.onclose = () => {
    if (socket === ws) socket = null;
    checked = false; // The helper may come back as a newer one.
    clearTimeout(stale);
    rate = null;
    if (update) {
      update = null;
      notify();
    }
    change("missing");
    setTimeout(connect, RETRY_MS);
  };
}

export const dmxHelper = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get: () => status,
  /** The newest tag, when the running helper is older than it. */
  getUpdate: () => update,
  /** The frames per second the helper really sends, or null while it says none. */
  getRate: () => rate,
  /** Goes up with every report of the rate. */
  getBeat: () => beat,
  /** Starts looking for the helper, and keeps looking. Once per page load. */
  start() {
    if (started) return;
    started = true;
    connect();
    dmx.start();
  },
};
