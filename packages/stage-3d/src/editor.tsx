"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, Delete } from "lucide-react";
import { Button } from "@app/ui/components/button";
import type { EditorState, MountedEditor } from "./editor-engine";
import { TRUSS_PIECES } from "./pieces";
import type { Turn, TurnKeys } from "./turn-hints";

/** The look of a keyboard key. */
const KEY = "items-center justify-center border border-b-4 border-ink bg-bone text-ink";

/** The keys that turn the piece being placed, and the way each turns it. */
const TURN_KEYS: { way: Turn; key: string }[] = [
  { way: "left", key: "j" },
  { way: "right", key: "l" },
  { way: "up", key: "i" },
  { way: "down", key: "k" },
  { way: "rollLeft", key: "u" },
  { way: "rollRight", key: "o" },
  { way: "spin", key: "r" },
];

/** As many number keys as a snapped piece has free ends at most: they pick the end it is joined by. */
const END_KEYS = Array.from({ length: Math.max(...TRUSS_PIECES.map((p) => p.ports.length)) - 1 }, (_, i) => String(i + 1));

/** The URL's query parameter that holds the design, so a link to the editor opens it. */
const DESIGN_PARAM = "d";

/** All the editor's copy. Plain strings, so it can come from a server component. */
export type EditorLabels = {
  toolbox: string;
  /** Follows the number of a piece still to build with, e.g. "3 tilbage". */
  left: string;
  /** The Backspace key's name, shown while a piece is selected: it deletes it. */
  backspace: string;
  /** The button shown while no piece touches the floor: it moves them all down onto it. */
  ground: string;
  failed: string;
};

/**
 * The truss editor, covering the whole window: the toolbox on the left, the 3D view on the right.
 * three.js is fetched after mount.
 */
export function StageEditor({
  labels,
  stock,
}: {
  labels: EditorLabels;
  /** How many of each piece there are to build with, by piece name. */
  stock: Record<string, number>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<MountedEditor>(null);
  const keys = useRef<TurnKeys>({});
  const numbers = useRef<HTMLElement[]>([]);
  const [state, setState] = useState<EditorState>({ tool: null, selected: false, floating: false, left: {}, design: "" });
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const { tool } = state;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    import("./editor-engine")
      .then(({ mountEditor }) => {
        if (cancelled) return;
        const design = new URLSearchParams(window.location.search).get(DESIGN_PARAM) ?? "";
        editor.current = mountEditor(el, stock, keys.current, numbers.current, setState, design);
        setPreviews(editor.current.previews);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
    // The page underneath must not scroll.
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      cancelled = true;
      editor.current?.dispose();
      editor.current = null;
      root.style.overflow = overflow;
    };
  }, [stock]);

  // The address always holds the design, so copying it shares what is on screen. Replaced, not pushed:
  // Back leaves the editor instead of undoing pieces one by one.
  useEffect(() => {
    if (status !== "ready") return;
    const url = new URL(window.location.href);
    if ((url.searchParams.get(DESIGN_PARAM) ?? "") === state.design) return;
    if (state.design) url.searchParams.set(DESIGN_PARAM, state.design);
    else url.searchParams.delete(DESIGN_PARAM);
    window.history.replaceState(window.history.state, "", url);
  }, [state.design, status]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") editor.current?.setTool(null);
      if (e.key === "Backspace") {
        e.preventDefault();
        editor.current?.remove();
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const turn = TURN_KEYS.find((k) => k.key === e.key.toLowerCase());
      if (turn) {
        e.preventDefault();
        editor.current?.turn(turn.way);
      }
      if (END_KEYS.includes(e.key)) {
        e.preventDefault();
        editor.current?.joinBy(Number(e.key));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  return (
    <main className="fixed inset-0 z-[60] flex bg-background">
      <aside className="flex w-36 shrink-0 flex-col gap-2 overflow-y-auto overscroll-contain bg-card p-2 sm:w-56 sm:p-3">
        <h1 className="font-display text-xl font-bold">{labels.toolbox}</h1>
        {TRUSS_PIECES.map((piece) => (
          <Button
            key={piece.id}
            variant={tool === piece.id ? "default" : "outline"}
            aria-pressed={tool === piece.id}
            disabled={state.left[piece.id] === 0}
            className="h-auto shrink-0 flex-col gap-1 whitespace-normal px-2 py-2 text-center leading-tight"
            onClick={() => editor.current?.setTool(tool === piece.id ? null : piece.id)}
          >
            {previews[piece.id] ? (
              // A data URL drawn in the browser: nothing for an image optimiser to do.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previews[piece.id]} alt="" width={96} height={64} className={tool === piece.id ? "brightness-0" : undefined} />
            ) : (
              <span className="block h-16 w-24" />
            )}
            {piece.name}
            {piece.id in state.left && (
              <span className="text-xs opacity-70">
                {state.left[piece.id]} {labels.left}
              </span>
            )}
          </Button>
        ))}
      </aside>

      <div className="relative min-w-0 flex-1">
        <div ref={host} className="absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {TURN_KEYS.map(({ way, key }) => (
            <kbd
              key={way}
              ref={(el) => {
                if (el) keys.current[way] = el;
              }}
              className={`absolute left-0 top-0 hidden size-7 font-display text-sm font-bold uppercase ${KEY}`}
            >
              {key}
            </kbd>
          ))}
          {END_KEYS.map((key, i) => (
            <kbd
              key={key}
              ref={(el) => {
                if (el) numbers.current[i] = el;
              }}
              className={`absolute left-0 top-0 hidden size-7 font-display text-sm font-bold ${KEY}`}
            >
              {key}
            </kbd>
          ))}
        </div>
        {state.selected && (
          <kbd className={`pointer-events-none absolute left-3 top-3 flex h-8 gap-1.5 px-2 font-display text-sm font-bold ${KEY}`}>
            <Delete className="size-4" aria-hidden />
            {labels.backspace}
          </kbd>
        )}
        {state.floating && (
          <Button size="sm" className="absolute left-1/2 top-3 -translate-x-1/2" onClick={() => editor.current?.ground()}>
            <ArrowDownToLine className="size-4" aria-hidden />
            {labels.ground}
          </Button>
        )}
        {status === "failed" && (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center">{labels.failed}</p>
        )}
      </div>
    </main>
  );
}
