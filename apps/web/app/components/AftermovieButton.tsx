"use client";

import { Play, X } from "lucide-react";
import { useRef } from "react";
import { getDictionary } from "../lib/dictionary";
import type { Lang } from "../lib/i18n";

type Props = {
  src: string;
  poster?: string;
  name: string;
  lang: Lang;
};

export function AftermovieButton({ src, poster, name, lang }: Props) {
  const t = getDictionary(lang).eventsPage;
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  const open = () => {
    dialog.current?.showModal();
    video.current?.play().catch(() => {});
  };

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        data-umami-event="aftermovie-play"
        data-umami-event-name={name}
        className="inline-flex h-14 shrink-0 items-center gap-3 bg-signal px-6 font-display font-bold text-ink transition-transform active:scale-[0.98]"
      >
        <Play className="size-4 shrink-0 fill-current" />
        {t.playAftermovie}
      </button>
      <dialog
        ref={dialog}
        aria-label={t.aftermovieLabel(name)}
        onClose={() => video.current?.pause()}
        onClick={(e) => e.target === dialog.current && close()}
        className="m-auto w-[min(92vw,72rem)] bg-background p-0 text-foreground backdrop:bg-black/80"
      >
        <button
          type="button"
          onClick={close}
          aria-label={t.close}
          className="absolute right-2 top-2 z-10 grid size-11 place-items-center bg-ink/80 text-foreground hover:bg-ink"
        >
          <X className="size-5" />
        </button>
        <video
          ref={video}
          src={src}
          poster={poster}
          controls
          playsInline
          preload="none"
          className="aspect-video w-full bg-black"
        />
      </dialog>
    </>
  );
}
