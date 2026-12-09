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

/** What each channel is set to, 0-255. Kept here, so it survives moving between pages. */
const levels = new Uint8Array(CHANNELS);
export const getLevel = (channel: number) => levels[channel - 1];
export const setLevel = (channel: number, value: number) => {
  levels[channel - 1] = value;
  send();
  changed();
};

/** A channel that is switched off sends 0, and keeps its level for when it is switched on again. All start off. */
const off = new Uint8Array(CHANNELS).fill(1);
export const isActive = (channel: number) => !off[channel - 1];
export const setActive = (channel: number, active: boolean) => {
  off[channel - 1] = active ? 0 : 1;
  send();
  changed();
};

const levelListeners = new Set<() => void>();
const changed = () => levelListeners.forEach((listener) => listener());
/** Calls `listener` whenever a level or a switch changes. Returns how to stop. */
export const onLevels = (listener: () => void) => {
  levelListeners.add(listener);
  return () => void levelListeners.delete(listener);
};

/** What is being sent on a channel: its level, or 0 while it is switched off. */
export const sentLevel = (channel: number) => (off[channel - 1] ? 0 : levels[channel - 1]);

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
    const numbers = refs.map((r) => TAG.exec(r.ref.replace("refs/tags/", ""))?.[1]).filter((n) => n !== undefined).map(Number);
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

/** Hands the helper the levels, up to the last channel that isn't 0. */
function send() {
  if (socket?.readyState !== WebSocket.OPEN) return;
  const out = new Uint8Array(CHANNELS);
  let length = 1;
  for (let i = 0; i < CHANNELS; i++) {
    out[i] = off[i] ? 0 : levels[i];
    if (out[i]) length = i + 1;
  }
  socket.send(out.subarray(0, length));
}

function connect() {
  const ws = new WebSocket(`ws://127.0.0.1:${HELPER_PORT}/`);
  socket = ws;
  ws.onopen = () => {
    change("nodongle"); // The helper says right away whether it has the dongle.
    send();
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
  },
};
