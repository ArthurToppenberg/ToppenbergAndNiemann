"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowBigUp, ArrowDownToLine, Delete, Settings, Unlink } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@app/ui/components/dropdown-menu";
import { cn } from "@app/ui/lib/utils";
import type { EditorState, MountedEditor } from "./editor-engine";
import { LIGHT_PIECES, type LightsData } from "@app/fixtures";
import { NEW_UNIVERSE_OBJECTS, OBJECT_PIECES, OBJECT_STOCK, type ObjectsData } from "@app/objects";
import { TRUSS_PIECES, type TrussData } from "@app/truss";
import type { Turn, TurnKeys } from "./turn-hints";

const NOTHING: TrussData = { pieces: [] };
const NO_LIGHTS: LightsData = { fixtures: [] };
const NO_OBJECTS: ObjectsData = { objects: [] };
const NONE: Record<string, number> = {};
const NONE_LEVELS: Record<string, number[]> = {};

/** Where this browser keeps whether the emitters are shown. */
const EMITTERS_STORAGE = "tn-editor:emitters";

/** What the toolbox can show. */
const TOOLBOXES = { truss: TRUSS_PIECES, lights: LIGHT_PIECES, objects: OBJECT_PIECES };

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

/** Where a key press is typing or working a control, not a command to the editor. */
const NOT_FOR_THE_EDITOR = "input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu]";

/** All the editor's copy. Plain strings, so it can come from a server component. */
export type EditorLabels = {
  toolbox: string;
  /** Follows the number of a piece still to build with, e.g. "3 tilbage". */
  left: string;
  /** The Backspace key's name, shown while a piece is selected: it deletes it. */
  backspace: string;
  /** Shown while a piece is selected: Shift turns it in small steps. */
  shift: string;
  /** The button shown while the selected piece is joined to others: it moves it clear of them. */
  detach: string;
  /** The button shown while no piece touches the floor: it moves them all down onto it. */
  ground: string;
  /** The settings button in the 3D view. */
  settings: string;
  /** The setting that shows a grey box where each light's emitters are. */
  emitters: string;
  /** The setting that places, moves, turns and deletes pieces on both sides of the DJ at once. */
  mirror: string;
  /** The setting that gives everything already placed a mirror image, once. */
  mirrorAll: string;
  /** Follows the name of a piece that was not placed, because its mirror image needs another of it. */
  mirrorStock: string;
  /** Follows the name of a piece that was not placed, because its mirror image would stand in it. */
  mirrorMiddle: string;
  failed: string;
};

type Editor = {
  labels: EditorLabels;
  state: EditorState;
  /** A picture of each piece, once the 3D view has started. */
  previews: Record<string, string>;
  failed: boolean;
  setTool: (id: string | null) => void;
  detach: () => void;
  ground: () => void;
  emitters: boolean;
  setEmitters: (on: boolean) => void;
  mirror: boolean;
  setMirror: (on: boolean) => void;
  mirrorAll: () => void;
  onKey: (e: KeyboardEvent) => void;
  /** The element the 3D view is drawn in. */
  setHost: (el: HTMLDivElement | null) => void;
  /** The key icons the 3D view moves around. */
  setTurnKey: (way: Turn, el: HTMLElement) => void;
  setEndKey: (index: number, el: HTMLElement) => void;
};

const EditorContext = createContext<Editor | null>(null);

function useEditor(): Editor {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("Only inside <StageEditorProvider>");
  return editor;
}

/** Fetches what the editor loads after mount, ahead of time. */
export const preloadEditor = () => import("./editor-engine");

/**
 * One truss editor, shared by the `<StageToolbox>` and `<StageView>` inside it, wherever they are
 * laid out. It runs while the view is mounted, and a view mounted again gets the same design back.
 * three.js is fetched after mount.
 */
export function StageEditorProvider({
  labels,
  stock,
  design: initialDesign = NOTHING,
  lightStock = NONE,
  lights: initialLights = NO_LIGHTS,
  objects: initialObjects = NO_OBJECTS,
  levels = NONE_LEVELS,
  onLoad,
  onDesign,
  onLights,
  onObjects,
  children,
}: {
  labels: EditorLabels;
  /** How many of each piece there are to build with, by piece id. */
  stock: Record<string, number>;
  /** The design to start with, as `onDesign` gave it. Read once. */
  design?: TrussData;
  /** The same for the lights; without it there are none to place. */
  lightStock?: Record<string, number>;
  /** The lights to start with, as `onLights` gave them. Read once. */
  lights?: LightsData;
  /** The same for the objects. */
  objects?: ObjectsData;
  /** What the emitters glow, while they are shown: the level (0-255) of each channel of each placed light, in the order of its profile, by the light's id. A light that isn't in it is grey. */
  levels?: Record<string, number[]>;
  /** Called once the starting design is built; false for whatever of it could not be. */
  onLoad?: (complete: { truss: boolean; lights: boolean; objects: boolean }) => void;
  /** Called with the design on screen, once loaded and after every change. */
  onDesign?: (design: TrussData) => void;
  /** The same for the lights. */
  onLights?: (lights: LightsData) => void;
  /** The same for the objects. */
  onObjects?: (objects: ObjectsData) => void;
  children: ReactNode;
}) {
  /** What a view that mounts builds: the starting design, then whatever was last on screen. */
  const latest = useRef({ design: initialDesign, lights: initialLights, objects: initialObjects });
  const firstLoad = useRef(onLoad);
  const editor = useRef<MountedEditor>(null);
  const turnKeys = useRef<TurnKeys>({});
  const endKeys = useRef<HTMLElement[]>([]);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [state, setState] = useState<EditorState>({ tool: null, selected: false, joined: false, floating: false, left: {}, design: NOTHING, lights: NO_LIGHTS, objects: NO_OBJECTS, blocked: null });
  const [emitters, showEmitters] = useState(false);
  /** What a view that mounts starts with. */
  const emittersShown = useRef(false);
  const [mirror, mirrorOn] = useState(false);
  /** What a view that mounts starts with. */
  const mirrored = useRef(false);
  const levelsNow = useRef(levels);
  levelsNow.current = levels;
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    if (!host) return;
    let cancelled = false;
    import("./editor-engine")
      .then(({ mountEditor }) => {
        if (cancelled) return;
        const changed = (next: EditorState) => {
          latest.current = { design: next.design, lights: next.lights, objects: next.objects };
          setState(next);
        };
        const { design, lights, objects } = latest.current;
        editor.current = mountEditor(host, { ...stock, ...lightStock, ...OBJECT_STOCK }, turnKeys.current, endKeys.current, changed, design, lights, objects);
        editor.current.setLevels(levelsNow.current);
        editor.current.showEmitters(emittersShown.current);
        editor.current.setMirror(mirrored.current);
        setPreviews(editor.current.previews);
        firstLoad.current?.({ truss: editor.current.complete, lights: editor.current.lightsComplete, objects: editor.current.objectsComplete });
        firstLoad.current = undefined;
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
    return () => {
      cancelled = true;
      editor.current?.dispose();
      editor.current = null;
      setStatus("loading");
    };
  }, [host, stock, lightStock]);

  useEffect(() => {
    if (status === "ready") editor.current?.setLevels(levels);
  }, [levels, status]);

  useEffect(() => {
    if (status === "ready") onDesign?.(state.design);
  }, [state.design, status, onDesign]);

  useEffect(() => {
    if (status === "ready") onLights?.(state.lights);
  }, [state.lights, status, onLights]);

  useEffect(() => {
    if (status === "ready") onObjects?.(state.objects);
  }, [state.objects, status, onObjects]);

  const setTool = useCallback((id: string | null) => editor.current?.setTool(id), []);
  const detach = useCallback(() => editor.current?.detach(), []);
  const ground = useCallback(() => editor.current?.ground(), []);
  const setMirror = useCallback((on: boolean) => {
    mirrored.current = on;
    mirrorOn(on);
    editor.current?.setMirror(on);
  }, []);
  const mirrorAll = useCallback(() => editor.current?.mirrorAll(), []);
  const setEmitters = useCallback((on: boolean) => {
    emittersShown.current = on;
    showEmitters(on);
    editor.current?.showEmitters(on);
    try {
      window.localStorage.setItem(EMITTERS_STORAGE, String(on));
    } catch {
      // Storage full or blocked: the setting just isn't kept.
    }
  }, []);

  // What this browser chose last time. Read after mount, so the server's page and the first render agree.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(EMITTERS_STORAGE) !== "true") return;
    } catch {
      return;
    }
    emittersShown.current = true;
    showEmitters(true);
    editor.current?.showEmitters(true);
  }, []);
  const setTurnKey = useCallback((way: Turn, el: HTMLElement) => {
    turnKeys.current[way] = el;
  }, []);
  const setEndKey = useCallback((index: number, el: HTMLElement) => {
    endKeys.current[index] = el;
  }, []);

  const onKey = useCallback((e: KeyboardEvent) => {
    // Not `instanceof Element`: an element in a popped-out window belongs to that window's classes.
    if ((e.target as Partial<Element> | null)?.closest?.(NOT_FOR_THE_EDITOR)) return;
    if (e.key === "Escape") editor.current?.setTool(null);
    if (e.key === "Backspace") {
      e.preventDefault();
      editor.current?.remove();
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const turn = TURN_KEYS.find((k) => k.key === e.key.toLowerCase());
    if (turn) {
      e.preventDefault();
      editor.current?.turn(turn.way, e.shiftKey);
    }
    if (END_KEYS.includes(e.key)) {
      e.preventDefault();
      editor.current?.joinBy(Number(e.key));
    }
  }, []);

  const value = useMemo(
    () => ({ labels, state, previews, failed: status === "failed", setTool, detach, ground, emitters, setEmitters, mirror, setMirror, mirrorAll, onKey, setHost, setTurnKey, setEndKey }),
    [labels, state, previews, status, setTool, detach, ground, emitters, setEmitters, mirror, setMirror, mirrorAll, onKey, setTurnKey, setEndKey],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

/** The pieces to build with, as buttons that pick one up: one column where narrow, more where there is room. */
export function StageToolbox({ kind = "truss", className }: { kind?: keyof typeof TOOLBOXES; className?: string }) {
  const { labels, state, previews, setTool } = useEditor();
  return (
    <div className={cn("grid auto-rows-max grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2", className)}>
      {TOOLBOXES[kind].map((piece) => {
        const picked = state.tool === piece.id;
        return (
          <Button
            key={piece.id}
            variant={picked ? "default" : "outline"}
            aria-pressed={picked}
            disabled={state.left[piece.id] === 0}
            className="h-auto min-w-0 flex-col gap-1 whitespace-normal px-2 py-2 text-center leading-tight"
            onClick={() => setTool(picked ? null : piece.id)}
          >
            {previews[piece.id] ? (
              // A data URL drawn in the browser: nothing for an image optimiser to do.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previews[piece.id]} alt="" width={96} height={64} className={picked ? "brightness-0" : undefined} />
            ) : (
              <span className="block h-16 w-24 max-w-full" />
            )}
            {piece.name}
            {Number.isFinite(state.left[piece.id]) && (
              <span className="text-xs opacity-70">
                {state.left[piece.id]} {labels.left}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}

/**
 * The 3D view, with the key hints laid over it. While mounted it takes the editor's keyboard
 * shortcuts.
 */
export function StageView({ className, children }: { className?: string; children?: ReactNode }) {
  const { labels, state, failed, detach, ground, emitters, setEmitters, mirror, setMirror, mirrorAll, onKey, setHost, setTurnKey, setEndKey } = useEditor();

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);

  return (
    <div className={cn("relative min-h-0 min-w-0 overflow-hidden", className)}>
      <div ref={setHost} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {TURN_KEYS.map(({ way, key }) => (
          <kbd
            key={way}
            ref={(el) => {
              if (el) setTurnKey(way, el);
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
              if (el) setEndKey(i, el);
            }}
            className={`absolute left-0 top-0 hidden size-7 font-display text-sm font-bold ${KEY}`}
          >
            {key}
          </kbd>
        ))}
      </div>
      {state.selected && (
        <div className="pointer-events-none absolute left-3 top-3 flex gap-2">
          <kbd className={`flex h-8 gap-1.5 px-2 font-display text-sm font-bold ${KEY}`}>
            <Delete className="size-4" aria-hidden />
            {labels.backspace}
          </kbd>
          <kbd className={`flex h-8 gap-1.5 px-2 font-display text-sm font-bold ${KEY}`}>
            <ArrowBigUp className="size-4" aria-hidden />
            {labels.shift}
          </kbd>
        </div>
      )}
      {state.joined && (
        <Button size="sm" className="absolute bottom-3 left-1/2 -translate-x-1/2" onClick={detach}>
          <Unlink className="size-4" aria-hidden />
          {labels.detach}
        </Button>
      )}
      {state.floating && (
        <Button size="sm" className="absolute left-1/2 top-3 -translate-x-1/2" onClick={ground}>
          <ArrowDownToLine className="size-4" aria-hidden />
          {labels.ground}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="icon-sm" variant="outline" className="absolute right-3 top-3" aria-label={labels.settings} />}>
          <Settings aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuCheckboxItem checked={emitters} onCheckedChange={setEmitters}>
            {labels.emitters}
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked={mirror} onCheckedChange={setMirror}>
            {labels.mirror}
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem onClick={mirrorAll}>{labels.mirrorAll}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {state.blocked && (
        <p role="alert" className="absolute bottom-3 left-3 max-w-[60%] border border-ink bg-bone px-3 py-2 text-sm text-ink">
          {state.blocked.piece} {state.blocked.why === "stock" ? labels.mirrorStock : labels.mirrorMiddle}
        </p>
      )}
      {failed && <p className="absolute inset-0 flex items-center justify-center p-6 text-center">{labels.failed}</p>}
      {children}
    </div>
  );
}

/** The truss editor covering the whole window: the toolbox on the left, the 3D view on the right. */
export function StageEditor({ labels, stock }: { labels: EditorLabels; stock: Record<string, number> }) {
  // The page underneath must not scroll.
  useEffect(() => {
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, []);

  return (
    <StageEditorProvider labels={labels} stock={stock} objects={NEW_UNIVERSE_OBJECTS}>
      <main className="fixed inset-0 z-[60] flex bg-background">
        <aside className="flex w-36 shrink-0 flex-col gap-2 overflow-y-auto overscroll-contain bg-card p-2 sm:w-56 sm:p-3">
          <h1 className="font-display text-xl font-bold">{labels.toolbox}</h1>
          <StageToolbox />
        </aside>
        <StageView className="flex-1" />
      </main>
    </StageEditorProvider>
  );
}
