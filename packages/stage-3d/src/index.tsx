"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StagePart } from "@app/stage";

/**
 * A stage as a 3D model the viewer can turn. three.js is only fetched once the element is near the
 * screen; until then, and wherever WebGL is unavailable, `children` (e.g. the 2D drawing) shows.
 * `hint` is laid over the model once it is ready, e.g. "drag to turn".
 *
 * Takes the model's parts and size rather than the model itself: only plain data crosses from a
 * server component to this client one.
 */
export function Stage3D({
  parts,
  width,
  height,
  hint,
  children,
}: {
  parts: StagePart[];
  width: number;
  height: number;
  hint?: ReactNode;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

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
            teardown = mountStage(el, { parts, width, height });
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
    };
  }, [parts, width, height]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div style={{ height: "100%", visibility: ready ? "hidden" : undefined }}>{children}</div>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      {ready && hint}
    </div>
  );
}
