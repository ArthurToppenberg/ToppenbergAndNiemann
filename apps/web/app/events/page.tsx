import type { Metadata } from "next";
import Image from "next/image";
import { PhotoMosaic } from "../components/PhotoMosaic";
import { ContactCTA } from "../components/ContactCTA";
import { events } from "../lib/catalog";

export const metadata: Metadata = {
  title: "Events",
  description:
    "Events produced by Toppenberg & Niemann: Kampsax, Pitbull, Sensommer, Marathon Bar and more.",
};

// Events with more photos than this show a rotating 3x3 mosaic instead.
const MOSAIC_THRESHOLD = 9;

export default function EventsPage() {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="flex flex-col gap-5 pb-14">
          <p className="eyebrow text-muted-foreground">Tents, halls and open fields</p>
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
            Events
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            A look at the rigs and the nights we have produced, from the build to
            the last song.
          </p>
        </div>

        <div className="flex flex-col border-t">
          {events.map(({ name, photos, videos = [] }, eventIndex) => (
            <section key={name} className="flex flex-col gap-6 border-b py-10">
              <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-signal sm:text-6xl">
                {name}
              </h2>
              {photos.length > MOSAIC_THRESHOLD && (
                <PhotoMosaic photos={photos} name={name} />
              )}
              {(photos.length <= MOSAIC_THRESHOLD || videos.length > 0) && (
                <ul className="grid gap-4 sm:grid-cols-3">
                  {(photos.length <= MOSAIC_THRESHOLD ? photos : []).map((src, n) => (
                    <li key={`${src}-${n}`} className="relative aspect-[4/3] overflow-hidden border bg-muted">
                      <Image
                        src={src}
                        alt={`${name} photo ${n + 1}`}
                        fill
                        loading={eventIndex === 0 ? "eager" : "lazy"}
                        unoptimized
                        className="object-cover"
                        sizes="(min-width: 640px) 33vw, 100vw"
                      />
                    </li>
                  ))}
                  {videos.map((src) => (
                    <li key={src} className="relative aspect-[4/3] overflow-hidden border bg-muted">
                      <video
                        src={src}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        aria-label={`${name} video`}
                        className="h-full w-full object-cover"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
      <ContactCTA />
    </main>
  );
}
