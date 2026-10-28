"use client";

import { Play, X } from "lucide-react";
import { useRef } from "react";

type Props = {
  src: string;
  name: string;
};

export function AftermovieButton({ src, name }: Props) {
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
        className="inline-flex h-12 shrink-0 items-center gap-3 bg-signal px-6 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
      >
        <Play className="size-4 shrink-0 fill-current" />
        Play after movie
      </button>
      <dialog
        ref={dialog}
        aria-label={`${name} after movie`}
        onClose={() => video.current?.pause()}
        onClick={(e) => e.target === dialog.current && close()}
        className="m-auto w-[min(92vw,72rem)] bg-background p-0 text-foreground backdrop:bg-black/80"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-2 top-2 z-10 grid size-10 place-items-center bg-ink/70 text-foreground hover:bg-ink"
        >
          <X className="size-5" />
        </button>
        <video
          ref={video}
          src={src}
          controls
          playsInline
          preload="none"
          className="aspect-video w-full bg-black"
        />
      </dialog>
    </>
  );
}
