// Saving a part of a universe on bad wifi. Every change is kept in this browser at once, and sent to the
// server in the background, again and again until it arrives. A part's data is handled as its JSON.
// Browser only.

import { PARTS, type Part } from "./parts.ts";

export type SaveStatus =
  /** Everything is in the database. */
  | "saved"
  /** Everything is in the database, but the browser is offline. */
  | "offline"
  /** A change is kept in this browser and about to be sent. */
  | "local"
  | "saving"
  /** A change is kept in this browser, and the server can't be reached. */
  | "unreachable"
  /** A change is only on this page: it is held back, or the browser's storage refused it. */
  | "unsaved"
  | "login"
  | "missing";

export type SaveState = {
  status: SaveStatus;
  /** There is something on this page that is not in the database. */
  dirty: boolean;
  /** Nothing is saved until `release`: the part could not be built as it was stored. */
  held: boolean;
};

/** The statuses, the one most in need of attention first. */
const WORST: SaveStatus[] = ["missing", "login", "unsaved", "unreachable", "offline", "saving", "local", "saved"];

/** The state of several parts as one: what the page shows. */
export const combined = (states: SaveState[]): SaveState => ({
  status: WORST.find((status) => states.some((s) => s.status === status))!,
  dirty: states.some((s) => s.dirty),
  held: states.some((s) => s.held),
});

/** Quiet time after the last change before it is sent, ms. */
const DEBOUNCE = 2000;
const RETRY_MAX = 30_000;
/** A request that hangs this long counts as not reaching the server. */
const TIMEOUT = 15_000;

/** How many unanswered sends are remembered. */
const TRIED_MAX = 20;
/** Browsers refuse a `keepalive` request with a body over 64 KB: a bigger save goes without. */
const KEEPALIVE_MAX = 60_000;

/** What the browser keeps while a change has not reached the database, as far as it knows. */
type Local = {
  data: string;
  /** What the database had when this was kept. */
  base: string;
  /** Sent since then without an answer: the database may have any of these. */
  tried: string[];
};
const key = (universeId: number, part: Part) => `tn-app:universe:${universeId}:${part}`;

function forgetPart(universeId: number, part: Part) {
  try {
    window.localStorage.removeItem(key(universeId, part));
  } catch {
    // Storage blocked: nothing was kept.
  }
}

/** Everything the browser keeps of a universe. */
export function forgetLocal(universeId: number) {
  for (const part of Object.keys(PARTS) as Part[]) forgetPart(universeId, part);
}

function readLocal(universeId: number, part: Part): Local | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(key(universeId, part)) ?? "null") as Local | null;
    return typeof kept?.data === "string" && Array.isArray(kept.tried) ? kept : null;
  } catch {
    return null;
  }
}

export function createAutosave(universeId: number, part: Part, server: string) {
  const local = readLocal(universeId, part);
  // A change kept from earlier wins only if nobody else has saved since: it was made on what the
  // database has now, or on top of one of its own sends. Otherwise it is old, and the database's wins.
  const newer = local && local.data !== server && (local.base === server || local.tried.includes(server)) ? local : null;
  if (local && !newer) forgetPart(universeId, part);
  /** What is on screen. */
  let current = newer ? newer.data : server;
  /** What the database has. */
  let saved = server;
  /** Sent without an answer since `saved`. */
  let tried: string[] = [];
  /** `current` is also in the browser's storage, or doesn't need to be. */
  let kept = true;
  let held = false;
  let sending = false;
  let failed = false;
  let stopped: "login" | "missing" | null = null;
  let delay = DEBOUNCE;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let leaving = false;
  const listeners = new Set<() => void>();

  const dirty = () => current !== saved;

  const status = (): SaveStatus => {
    if (stopped) return stopped;
    if (held) return dirty() ? "unsaved" : "saved";
    if (!dirty() && !sending) return navigator.onLine ? "saved" : "offline";
    if (!kept) return "unsaved";
    if (!navigator.onLine || failed) return "unreachable";
    return sending ? "saving" : "local";
  };

  let state: SaveState;
  const publish = () => {
    const next = { status: status(), dirty: dirty(), held };
    if (state && state.status === next.status && state.dirty === next.dirty && state.held === next.held) return;
    state = next;
    for (const listener of listeners) listener();
  };

  const keep = () => {
    // While a request is under way the database may be about to get something else than `current`.
    if (!dirty() && !sending) {
      forgetPart(universeId, part);
      kept = true;
      return;
    }
    try {
      window.localStorage.setItem(key(universeId, part), JSON.stringify({ data: current, base: saved, tried } satisfies Local));
      kept = true;
    } catch {
      kept = false;
    }
  };

  const schedule = (ms: number) => {
    clearTimeout(timer);
    if (dirty() && !held && stopped !== "missing") timer = setTimeout(send, ms);
  };

  async function send() {
    clearTimeout(timer);
    if (sending || held || stopped === "missing" || !dirty()) return;
    const sent = current;
    sending = true;
    tried = [...tried.filter((c) => c !== sent), sent].slice(-TRIED_MAX);
    // Written down first: the page may be gone before the answer is back.
    keep();
    publish();
    const body = `{"data":${sent}}`;
    let response: number;
    try {
      const result = await fetch(`/api/universes/${universeId}/parts/${part}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body,
        // So a last save still goes out while the tab is closing.
        keepalive: new Blob([body]).size < KEEPALIVE_MAX,
        signal: AbortSignal.timeout(TIMEOUT),
      });
      response = result.status;
    } catch {
      response = 0;
    }
    sending = false;
    failed = false;
    stopped = null;
    if (response === 204) {
      saved = sent;
      tried = [];
      delay = DEBOUNCE;
      if (!held) keep();
      schedule(DEBOUNCE);
    } else if (response === 401) {
      // Tried again on the next change, or on coming back from logging in in another tab.
      stopped = "login";
    } else if (response === 404) {
      stopped = "missing";
    } else {
      failed = true;
      schedule(delay);
      delay = Math.min(delay * 2, RETRY_MAX);
    }
    publish();
  }

  /** Tries right away: the network may be back, or the page is about to go. */
  const retry = () => {
    delay = DEBOUNCE;
    void send();
  };
  const online = () => {
    failed = false;
    retry();
    publish();
  };
  const visibility = () => retry();
  const beforeUnload = (e: BeforeUnloadEvent) => {
    if (dirty() && !leaving && stopped !== "missing") e.preventDefault();
  };

  if (newer) {
    tried = newer.tried;
    keep();
  }
  publish();

  return {
    /** What is on screen, or what to start from. */
    data: (): unknown => JSON.parse(current),
    state: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Starts sending and listening. Returns how to stop. */
    start() {
      window.addEventListener("online", online);
      window.addEventListener("offline", publish);
      window.addEventListener("focus", retry);
      window.addEventListener("pagehide", retry);
      window.addEventListener("beforeunload", beforeUnload);
      document.addEventListener("visibilitychange", visibility);
      schedule(0);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("online", online);
        window.removeEventListener("offline", publish);
        window.removeEventListener("focus", retry);
        window.removeEventListener("pagehide", retry);
        window.removeEventListener("beforeunload", beforeUnload);
        document.removeEventListener("visibilitychange", visibility);
      };
    },
    change(data: unknown) {
      const next = JSON.stringify(data);
      if (next === current) return;
      current = next;
      if (!held) {
        keep();
        schedule(DEBOUNCE);
      }
      publish();
    },
    /** Keeps the stored data untouched, here and in the database, until `release`. */
    hold() {
      held = true;
      clearTimeout(timer);
      publish();
    },
    release() {
      held = false;
      keep();
      void send();
      publish();
    },
    /** The page is being left on purpose: the browser needn't ask. */
    leave() {
      leaving = true;
    },
  };
}

export type Autosave = ReturnType<typeof createAutosave>;
