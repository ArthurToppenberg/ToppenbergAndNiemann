"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

const CELLS = 9;
const CELL_INTERVAL_MS = 10_000;
const FADE_MS = 1200;
const SIZES = "33vw";

type Layer = { id: number; src: string };

// A 3x3 grid where every cell crossfades to a random unseen photo every
// CELL_INTERVAL_MS. Each cell starts at a random offset so they don't all
// change together. The first render is deterministic (the first nine photos)
// so server and client markup match.
export function PhotoMosaic({ photos, alt }: { photos: string[]; alt: string }) {
  const nextId = useRef(CELLS);
  const [cells, setCells] = useState<Layer[][]>(() =>
    photos.slice(0, CELLS).map((src, i) => [{ id: i, src }]),
  );
  const topRef = useRef(photos.slice(0, CELLS));
  const [fading, setFading] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timers = new Set<ReturnType<typeof setTimeout>>();
    let cancelled = false;

    const swapCell = (cell: number) => {
      const shown = new Set(topRef.current);
      const pool = photos.filter((src) => !shown.has(src));
      const src = pool[Math.floor(Math.random() * pool.length)];
      if (!src) return;
      // Claim the photo now so no other cell picks it while it decodes.
      topRef.current[cell] = src;

      // Preload the same optimized candidate <Image> will request, not the original file.
      const { props } = getImageProps({ src, alt: "", fill: true, sizes: SIZES });
      const img = new window.Image();
      img.sizes = SIZES;
      img.srcset = props.srcSet ?? "";
      img.src = props.src;
      img.decode().catch(() => {}).then(() => {
        if (cancelled) return;
        const id = nextId.current++;
        setCells((latest) =>
          latest.map((layers, i) => (i === cell ? [...layers, { id, src }] : layers)),
        );
        // Two frames later flip the new layer to opaque so the transition runs.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setFading((f) => ({ ...f, [id]: true }))),
        );
        const t = setTimeout(() => {
          timers.delete(t);
          // Drop everything beneath the layer that has finished fading in.
          setCells((latest) =>
            latest.map((layers) => {
              const at = layers.findIndex((l) => l.id === id);
              return at > 0 ? layers.slice(at) : layers;
            }),
          );
        }, FADE_MS + 100);
        timers.add(t);
      });
    };

    const intervals: ReturnType<typeof setInterval>[] = [];
    for (let cell = 0; cell < CELLS; cell++) {
      const start = setTimeout(() => {
        timers.delete(start);
        swapCell(cell);
        intervals.push(setInterval(() => swapCell(cell), CELL_INTERVAL_MS));
      }, Math.random() * CELL_INTERVAL_MS);
      timers.add(start);
    }
    return () => {
      cancelled = true;
      intervals.forEach(clearInterval);
      timers.forEach(clearTimeout);
    };
  }, [photos]);

  return (
    <ul className="grid grid-cols-3 gap-2 sm:gap-4">
      {cells.map((layers, cell) => (
        <li key={cell} className="relative aspect-[4/3] overflow-hidden border bg-muted">
          {layers.map((layer, depth) => (
            <Image
              key={layer.id}
              src={layer.src}
              alt={alt}
              fill
              loading="lazy"
              className="object-cover transition-opacity ease-in-out"
              style={{
                transitionDuration: `${FADE_MS}ms`,
                opacity: depth === 0 || fading[layer.id] ? 1 : 0,
              }}
              sizes={SIZES}
            />
          ))}
        </li>
      ))}
    </ul>
  );
}
