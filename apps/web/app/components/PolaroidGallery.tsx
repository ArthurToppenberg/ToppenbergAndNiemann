import Image from "next/image";

// Every photo of an event as a print: white frame, a little crooked, a little out of line, so the
// prints overlap at the edges like photos spread over a table. The tilt and shift come from the
// photo's position in the list, so the page is the same on every render. No hover effects.
const tilt = (i: number) => ((i * 37) % 11) - 5; // -5 … 5 degrees
const shift = (i: number) => (((i * 53) % 17) - 8) * 1.5; // -12 … 12 px

export function PolaroidGallery({
  photos,
  alt,
  eager = false,
}: {
  photos: string[];
  alt: (n: number) => string;
  eager?: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 py-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-10 lg:grid-cols-4">
      {photos.map((src, i) => (
        <li key={`${src}-${i}`} className="relative" style={{ zIndex: i % 5 }}>
          <div
            className="tn-placeholder relative aspect-[3/4] border-[8px] border-bone shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:border-[10px]"
            style={{ transform: `translateY(${shift(i)}px) rotate(${tilt(i)}deg)` }}
          >
            <Image
              src={src}
              alt={alt(i + 1)}
              fill
              loading={(eager && i < 8) || src === "/placeholder.svg" ? "eager" : "lazy"}
              className="object-cover"
              sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 45vw"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
