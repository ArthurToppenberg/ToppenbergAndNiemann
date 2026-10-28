import type { Metadata } from "next";
import Image from "next/image";
import { PhotoMosaic } from "../components/PhotoMosaic";
import { AftermovieButton } from "../components/AftermovieButton";
import { ExpandableVideo } from "../components/ExpandableVideo";
import { ContactCTA } from "../components/ContactCTA";
import { events } from "../lib/events";

export const metadata: Metadata = {
  title: "Events",
  description:
    "Events produced by Toppenberg & Niemann: Kampsax, Pitbull, Sensommer, Marathon Bar and more.",
};

// Events with more photos than this show a rotating 3x3 mosaic instead.
const MOSAIC_THRESHOLD = 9;

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function EventsPage() {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="flex flex-col gap-5 pb-8">
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
            Events
          </h1>
        </div>

        <nav aria-label="Events" className="pb-14">
          <ul className="flex flex-col gap-2 font-display text-2xl font-bold uppercase">
            {events.map(({ name }) => (
              <li key={name}>
                <a
                  href={`#${slugify(name)}`}
                  className="underline-offset-4 hover:text-signal hover:underline"
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col border-t">
          {events.map(({ name, photos, videos = [], aftermovie }, eventIndex) => (
            <section
              key={name}
              id={slugify(name)}
              className="flex scroll-mt-20 flex-col gap-6 border-b py-10"
            >
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-signal sm:text-6xl">
                  {name}
                </h2>
                {aftermovie && <AftermovieButton src={aftermovie} name={name} />}
              </div>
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
                        loading={eventIndex === 0 || src === "/placeholder.svg" ? "eager" : "lazy"}
                        unoptimized
                        className="object-cover"
                        sizes="(min-width: 640px) 33vw, 100vw"
                      />
                    </li>
                  ))}
                  {videos.map((src) => (
                    <li key={src} className="relative aspect-[4/3] overflow-hidden border bg-muted">
                      <ExpandableVideo src={src} name={name} />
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
