// Only one tab of tn app may be open at a time: a second one would load the same universe and autosave
// over the first. The first tab holds a browser lock for as long as it lives (it is let go when the tab
// closes or reloads), and a tab that can't get it is blocked for good. Browser only.

export type TabStatus = "checking" | "open" | "blocked";

const LOCK = "tn-app:open-tab";
/** A reloaded tab may start before the browser has let go of the old page's lock. */
const GRACE_MS = 1500;

let status: TabStatus = "checking";
let started = false;
const listeners = new Set<() => void>();

const set = (next: TabStatus) => {
  status = next;
  for (const listener of listeners) listener();
};

function start() {
  started = true;
  // No Web Locks (an old browser): nothing to check with.
  if (!("locks" in navigator)) return set("open");
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GRACE_MS);
  navigator.locks
    .request(LOCK, { signal: giveUp.signal }, () => {
      clearTimeout(timer);
      set("open");
      // Held until the page is gone.
      return new Promise<never>(() => {});
    })
    .catch(() => set("blocked"));
}

export const tabStatus = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    if (!started) start();
    return () => void listeners.delete(listener);
  },
  get: () => status,
};
