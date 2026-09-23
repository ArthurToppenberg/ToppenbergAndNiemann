"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { GalleryItem } from "../lib/gallery";

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [open, setOpen] = useState<number | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (delta: number) =>
      setOpen((i) => (i === null ? i : (i + delta + items.length) % items.length)),
    [items.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close, step]);

  const current = open === null ? null : items[open];

  return (
    <>
      <ul className="columns-2 gap-4 sm:columns-3 lg:columns-4 [&>li]:mb-4">
        {items.map((item, index) => (
          <li key={item.slug} className="break-inside-avoid">
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label={`View ${item.title}`}
              className="group block w-full overflow-hidden rounded-xl border bg-muted transition-colors hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Image
                src={item.image}
                alt={item.title}
                width={item.width}
                height={item.height}
                loading={index < 3 ? "eager" : "lazy"}
                unoptimized
                className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
                sizes="(min-width: 640px) 33vw, 50vw"
              />
            </button>
          </li>
        ))}
      </ul>

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full p-2 text-white/80 hover:text-white"
          >
            <X className="size-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Previous"
            className="absolute left-2 rounded-full p-2 text-white/80 hover:text-white sm:left-4"
          >
            <ChevronLeft className="size-8" />
          </button>
          <Image
            src={current.image}
            alt={current.title}
            width={current.width}
            height={current.height}
            unoptimized
            className="max-h-[85vh] w-auto max-w-[calc(100vw-6rem)] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Next"
            className="absolute right-2 rounded-full p-2 text-white/80 hover:text-white sm:right-4"
          >
            <ChevronRight className="size-8" />
          </button>
        </div>
      )}
    </>
  );
}
