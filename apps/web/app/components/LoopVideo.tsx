// Silent looping clip from /public/video. Poster shows until it can play and
// stays as the fallback when autoplay is blocked or reduced motion is on.
export function LoopVideo({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <video
      className={className}
      src={`/video/${name}.mp4`}
      poster={`/video/${name}.jpg`}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden
    />
  );
}
