"use client";

import { useEffect, useRef } from "react";

type Props = {
  src: string;
  poster: string;
  /** MIME type incl. codecs, so browsers that can't decode it skip the download. */
  type: string;
  className?: string;
};

// Respect reduced motion and data-saver: show the poster only, don't download the video.
const shouldSkipVideo = () => {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !!connection?.saveData ||
    connection?.effectiveType === "2g" ||
    connection?.effectiveType === "slow-2g"
  );
};

export function HeroVideo({ src, poster, type, className }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || !shouldSkipVideo()) return;
    video.pause();
    video.removeAttribute("autoplay");
    video.preload = "none";
  }, []);

  return (
    <video
      ref={ref}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      disablePictureInPicture
      aria-hidden
      tabIndex={-1}
      className={className}
    >
      <source src={src} type={type} />
    </video>
  );
}
