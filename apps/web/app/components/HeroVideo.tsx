"use client";

export function HeroVideo({ src, className }: { src: string; className?: string }) {
  return (
    <video
      src={src}
      autoPlay
      muted
      loop
      playsInline
      className={className}
      ref={(el) => {
        if (el) el.playbackRate = 0.6;
      }}
    />
  );
}
