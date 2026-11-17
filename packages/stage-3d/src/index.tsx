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

/**
 * A stage as a 3D model the viewer can turn. three.js is only fetched once the element is near the
 * screen; until then, and wherever WebGL is unavailable, `children` (e.g. the 2D drawing) shows.
 * `hint` is laid over the model once it is ready, e.g. "drag to turn". `demo` adds a button, also once
 * the model is ready, that plays the light show.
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
  children,
}: {
  parts: StagePart[];
  width: number;
  height: number;
  hint?: ReactNode;
  demo?: DemoButton;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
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

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div style={{ height: "100%", visibility: ready ? "hidden" : undefined }}>{children}</div>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      {ready && hint}
      {ready && demo && (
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
