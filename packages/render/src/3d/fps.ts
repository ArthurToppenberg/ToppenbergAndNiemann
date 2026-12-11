// The frame counter shown in the corner of every 3D view: how many pictures the view drew in the last second.
// The views draw only when something changes, so it reads 0 while the picture stands still.

const FONT = "var(--font-michroma), ui-monospace, monospace";
/** How often the number is read off, in ms. It counts the frames of the second before. */
const EVERY = 250;
const WINDOW = 1000;

/** Puts the counter in `host` (which must be positioned). Call `frame` once for every picture drawn. */
export function createFpsMeter(host: HTMLElement) {
  const el = document.createElement("div");
  el.style.cssText = `position:absolute;top:8px;right:10px;z-index:1;pointer-events:none;user-select:none;font:400 11px/1 ${FONT};letter-spacing:.08em;color:#f5c242;opacity:.85;`;
  const value = document.createElement("span");
  value.style.cssText = "min-width:3ch;text-align:right";
  el.append(value);
  host.appendChild(el);

  let times: number[] = [];
  let shown = "";
  const read = () => {
    const now = performance.now();
    while (times.length && times[0] < now - WINDOW) times.shift();
    const text = String(times.length);
    if (text !== shown) value.textContent = shown = text;
  };
  read();
  const timer = setInterval(read, EVERY);

  return {
    frame() {
      times.push(performance.now());
    },
    dispose() {
      clearInterval(timer);
      times = [];
      el.remove();
    },
  };
}
