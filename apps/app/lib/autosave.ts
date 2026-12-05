// Saving a universe's truss on bad wifi. Every change is kept in this browser at once, and sent to the
// server in the background, again and again until it arrives. Browser only.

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
  /** Nothing is saved until `release`: the truss could not be built as it was stored. */
  held: boolean;
};

/** Quiet time after the last change before it is sent, ms. */
const DEBOUNCE = 2000;
const RETRY_MAX = 30_000;
/** A request that hangs this long counts as not reaching the server. */
const TIMEOUT = 15_000;

/** How many unanswered sends are remembered. */
const TRIED_MAX = 20;

/** What the browser keeps while a change has not reached the database, as far as it knows. */
type Local = {
  code: string;
  /** What the database had when this was kept. */
  base: string;
  /** Sent since then without an answer: the database may have any of these. */
  tried: string[];
};
const key = (universeId: number) => `tn-app:universe:${universeId}:truss`;

export function forgetLocal(universeId: number) {
  try {
    window.localStorage.removeItem(key(universeId));
  } catch {
    // Storage blocked: nothing was kept.
  }
}

function readLocal(universeId: number): Local | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(key(universeId)) ?? "null") as Local | null;
    return typeof kept?.code === "string" && Array.isArray(kept.tried) ? kept : null;
  } catch {
    return null;
  }
}

export function createAutosave(universeId: number, serverCode: string) {
  const local = readLocal(universeId);
  // A change kept from earlier wins only if nobody else has saved since: it was made on what the
  // database has now, or on top of one of its own sends. Otherwise it is old, and the database's wins.
  const newer = local && local.code !== serverCode && (local.base === serverCode || local.tried.includes(serverCode)) ? local : null;
  if (local && !newer) forgetLocal(universeId);
  /** What is on screen. */
  let code = newer ? newer.code : serverCode;
  /** What the database has. */
  let saved = serverCode;
  /** Sent without an answer since `saved`. */
  let tried: string[] = [];
  /** `code` is also in the browser's storage, or doesn't need to be. */
  let kept = true;
  let held = false;
  let sending = false;
  let failed = false;
  let stopped: "login" | "missing" | null = null;
  let delay = DEBOUNCE;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let leaving = false;
  const listeners = new Set<() => void>();

  const dirty = () => code !== saved;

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
    // While a request is under way the database may be about to get something else than `code`.
    if (!dirty() && !sending) {
      forgetLocal(universeId);
      kept = true;
      return;
    }
    try {
      window.localStorage.setItem(key(universeId), JSON.stringify({ code, base: saved, tried } satisfies Local));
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
    const sent = code;
    sending = true;
    tried = [...tried.filter((c) => c !== sent), sent].slice(-TRIED_MAX);
    // Written down first: the page may be gone before the answer is back.
    keep();
    publish();
    let response: number;
    try {
      const result = await fetch(`/api/universes/${universeId}/truss`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: sent }),
        // So a last save still goes out while the tab is closing.
        keepalive: true,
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
    code: () => code,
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
    change(next: string) {
      if (next === code) return;
      code = next;
      if (!held) {
        keep();
        schedule(DEBOUNCE);
      }
      publish();
    },
    /** Keeps the stored truss untouched, here and in the database, until `release`. */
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
