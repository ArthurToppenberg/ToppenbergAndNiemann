"use client";

import { Maximize2, X } from "lucide-react";
import { useRef } from "react";

type Props = {
  src: string;
  name: string;
};

export function ExpandableVideo({ src, name }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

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
        aria-label={`Expand ${name} video with sound`}
        className="group relative block h-full w-full cursor-pointer"
      >
        <video
          src={src}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="h-full w-full object-cover"
        />
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-2 bg-ink/70 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors group-hover:bg-signal group-hover:text-ink">
          <Maximize2 className="size-3.5" />
          Expand with sound
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={`${name} video`}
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
          loop
          playsInline
          preload="none"
          className="max-h-[90vh] w-full bg-black"
        />
      </dialog>
    </>
  );
}
