"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StagePart } from "@app/stage";
import type { MountedStage } from "./engine";

/** A button over the model that plays the stage's light show for a few seconds. Plain data, so it can come from a server component. */
export type DemoButton = {
  label: string;
  className?: string;
  /** Extra attributes for the button, e.g. analytics `data-` attributes. */
  attrs?: Record<string, string>;
};

/** A 2D/3D switch over the model, shown once the 3D model is ready. Plain data, so it can come from a server component. */
export type ViewToggle = {
  /** Accessible name of the button group. */
  label: string;
  label2d: string;
  label3d: string;
  /** Classes for both buttons. */
  className?: string;
  /** Extra classes for the button of the view that is showing. */
  activeClassName?: string;
  /** Extra attributes for both buttons, e.g. analytics `data-` attributes. */
  attrs?: Record<string, string>;
};

/**
 * A stage as a 3D model the viewer can turn. three.js is only fetched once the element is near the
 * screen; until then, and wherever WebGL is unavailable, `children` (e.g. the 2D drawing) shows.
 * `hint` is laid over the model once it is ready, e.g. "drag to turn". `demo` adds a button, also once
 * the model is ready, that plays the light show. `toggle` adds a 2D/3D switch (3D by default), also once
 * the model is ready; in 2D the drawing shows and the hint and demo button are hidden.
 *
 * Takes the model's parts and size rather than the model itself: only plain data crosses from a
 * server component to this client one.
 */
export function Stage3D({
  parts,
  width,
  height,
  hint,
  demo,
  toggle,
  children,
}: {
  parts: StagePart[];
  width: number;
  height: number;
  hint?: ReactNode;
  demo?: DemoButton;
  toggle?: ViewToggle;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<"2d" | "3d">("3d");
  const stage = useRef<MountedStage>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    let teardown: (() => void) | undefined;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        import("./engine")
          .then(({ mountStage }) => {
            if (cancelled) return;
            const mounted = mountStage(el, { parts, width, height });
            stage.current = mounted;
            teardown = mounted.dispose;
            setReady(true);
          })
          .catch(() => {
            // No WebGL (or the chunk failed): the drawing stays.
          });
      },
      { rootMargin: "300px" },
    );
    seen.observe(el);
    return () => {
      cancelled = true;
      seen.disconnect();
      teardown?.();
      stage.current = null;
      setPlaying(false);
    };
  }, [parts, width, height]);

  const show3d = ready && view === "3d";

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div style={{ height: "100%", visibility: show3d ? "hidden" : undefined }}>{children}</div>
      {/* Hidden, not unmounted, in 2D: it keeps its size and the model stays loaded. */}
      <div ref={host} style={{ position: "absolute", inset: 0, visibility: show3d || !ready ? undefined : "hidden" }} />
      {show3d && hint}
      {ready && toggle && (
        <div
          role="group"
          aria-label={toggle.label}
          style={{ position: "absolute", top: 12, right: 16, zIndex: 1, display: "flex" }}
        >
          {(["2d", "3d"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              className={[toggle.className, view === v && toggle.activeClassName].filter(Boolean).join(" ")}
              onClick={() => setView(v)}
              {...toggle.attrs}
              data-umami-event-view={toggle.attrs ? v : undefined}
            >
              {v === "2d" ? toggle.label2d : toggle.label3d}
            </button>
          ))}
        </div>
      )}
      {show3d && demo && (
        <button
          type="button"
          disabled={playing}
          className={demo.className}
          style={{ position: "absolute", bottom: 12, right: 16, zIndex: 1 }}
          onClick={() => {
            setPlaying(true);
            stage.current?.demo(() => setPlaying(false));
          }}
          {...demo.attrs}
        >
          {demo.label}
        </button>
      )}
    </div>
  );
}
