import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PhotoMosaic } from "../../components/PhotoMosaic";
import { AftermovieButton } from "../../components/AftermovieButton";
import { ExpandableVideo } from "../../components/ExpandableVideo";
import { ContactCTA } from "../../components/ContactCTA";
import { getDictionary } from "../../lib/dictionary";
import { eventName, events, posters } from "../../lib/events";
import { isLang } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/events">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { eventsPage } = getDictionary(lang);
  return pageMetadata(lang, "events", { title: eventsPage.title, description: eventsPage.description });
}

// Events with more photos than this show a rotating 3x3 mosaic instead.
const MOSAIC_THRESHOLD = 9;

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default async function EventsPage({ params }: PageProps<"/[lang]/events">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="w-full">
      <section className="frame grid gap-12 pb-24 pt-16 sm:pb-32 sm:pt-24 lg:grid-cols-12 lg:gap-x-8">
        <h1 data-reveal className="step-giant max-w-[9ch] lg:col-span-8">
          {t.eventsPage.heading}
        </h1>
        <p data-reveal style={{ "--d": "120ms" } as React.CSSProperties} className="step-lead max-w-[28ch] lg:col-span-8">
          {t.eventsPage.lead}
        </p>
        <nav aria-label={t.eventsPage.heading} className="lg:col-span-4 lg:self-end">
          <ul className="flex flex-col font-display text-xl font-bold">
            {events.map((event) => (
              <li key={event.name}>
                <a
                  href={`#${slugify(eventName(event, lang))}`}
                  className="block py-1.5 transition-colors hover:text-signal"
                >
                  {eventName(event, lang)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {events.map((event, eventIndex) => {
        const { photos, videos = [], aftermovie } = event;
        const name = eventName(event, lang);
        return (
          <section
            key={event.name}
            id={slugify(name)}
            className={`frame flex scroll-mt-16 flex-col gap-8 py-16 sm:py-24 ${
              eventIndex % 2 === 0 ? "bg-surface" : "bg-surface-2"
            }`}
          >
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <h2 data-reveal className="step-head max-w-[22ch] text-balance">
                {name}
              </h2>
              {aftermovie && <AftermovieButton src={aftermovie} poster={posters[aftermovie]} name={name} lang={lang} />}
            </div>
            {photos.length > MOSAIC_THRESHOLD && (
              <PhotoMosaic photos={photos} alt={t.eventsPage.mosaicAlt(name)} />
            )}
            {(photos.length <= MOSAIC_THRESHOLD || videos.length > 0) && (
              <ul className="grid gap-2 sm:grid-cols-3">
                {(photos.length <= MOSAIC_THRESHOLD ? photos : []).map((src, n) => (
                  <li key={`${src}-${n}`} className="relative aspect-[4/3] overflow-hidden bg-surface-3">
                    <Image
                      src={src}
                      alt={t.eventsPage.photoAlt(name, n + 1)}
                      fill
                      loading={eventIndex === 0 || src === "/placeholder.svg" ? "eager" : "lazy"}
                      className="object-cover"
                      sizes="(min-width: 640px) 33vw, 100vw"
                    />
                  </li>
                ))}
                {videos.map((src) => (
                  <li key={src} className="relative aspect-[4/3] overflow-hidden bg-surface-3">
                    <ExpandableVideo src={src} poster={posters[src]} name={name} lang={lang} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <ContactCTA lang={lang} />
    </main>
  );
}
