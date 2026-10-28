"use client";

import { Maximize2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { getDictionary } from "../lib/dictionary";
import type { Lang } from "../lib/i18n";

type Props = {
  src: string;
  name: string;
  lang: Lang;
};

export function ExpandableVideo({ src, name, lang }: Props) {
  const t = getDictionary(lang).eventsPage;
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLVideoElement>(null);

  // The silent preview only downloads and plays while it is on screen.
  useEffect(() => {
    const el = preview.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const open = () => {
    dialog.current?.showModal();
    if (video.current) {
      video.current.muted = false;
      video.current.play().catch(() => {});
    }
  };

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        data-umami-event="video-expand"
        data-umami-event-name={name}
        aria-label={t.expandLabel(name)}
        className="group relative block h-full w-full cursor-pointer"
      >
        <video
          ref={preview}
          src={src}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          className="h-full w-full object-cover"
        />
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-2 bg-ink/70 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors group-hover:bg-signal group-hover:text-ink">
          <Maximize2 className="size-3.5" />
          {t.expand}
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={t.videoLabel(name)}
        onClose={() => video.current?.pause()}
        onClick={(e) => e.target === dialog.current && close()}
        className="m-auto w-[min(92vw,72rem)] bg-background p-0 text-foreground backdrop:bg-black/80"
      >
        <button
          type="button"
          onClick={close}
          aria-label={t.close}
          className="absolute right-2 top-2 z-10 grid size-10 place-items-center bg-ink/70 text-foreground hover:bg-ink"
        >
          <X className="size-5" />
        </button>
        <video
          ref={video}
          src={src}
          controls
          loop
          playsInline
          preload="none"
          className="max-h-[90vh] w-full bg-black"
        />
      </dialog>
    </>
  );
}
