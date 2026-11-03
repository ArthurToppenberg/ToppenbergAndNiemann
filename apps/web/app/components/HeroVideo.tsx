"use client";

import { useEffect, useRef } from "react";

type Props = {
  src: string;
  poster: string;
  /** MIME type incl. codecs, so browsers that can't decode it skip the download. */
  type: string;
  className?: string;
};

// Respect reduced motion and data-saver: show the poster only, don't download the video. Below `lg`
// the home page is the phone version and this (hidden) hero is not on screen, so don't download it there.
const shouldSkipVideo = () => {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return (
    !matchMedia("(min-width: 1024px)").matches ||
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
    if (!video || shouldSkipVideo()) return;
    // Started here, not with the `autoPlay` attribute, so a browser never fetches it before we know it's wanted.
    video.preload = "metadata";
    video.play().catch(() => {});
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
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
