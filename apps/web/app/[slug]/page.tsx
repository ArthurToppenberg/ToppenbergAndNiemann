import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AftermovieButton } from "../components/AftermovieButton";
import { ContactCTA } from "../components/ContactCTA";
import { EventMedia } from "../components/EventMedia";
import { SnowBackground } from "../components/SnowBackground";
import { EventSummary } from "../components/EventSummary";
import { contact } from "../lib/contact";
import { dictionary } from "../lib/dictionary";
import { daysUntil, formatEventDate, isUpcoming } from "../lib/event-dates";
import { eventBySlug, events, posters } from "../lib/events";
import { eventHref, paths } from "../lib/routes";
import { eventMetadata } from "../lib/metadata";
import { siteUrl } from "../lib/site";

// Whether an event is upcoming or past changes with the calendar, so the static page is rebuilt hourly.
export const revalidate = 3600;

// Only the events in events.json exist; any other address is a 404.
export const dynamicParams = false;

export const generateStaticParams = () => events.map((event) => ({ slug: event.slug }));

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = eventBySlug(slug);
  if (!event) return {};
  const { eventPage } = dictionary;
  const name = event.name;
  return eventMetadata(slug, {
    title: name,
    // A written summary says more than the generic line, so it wins when there is one.
    description: event.summary ?? eventPage.description(name, formatEventDate(event.date)),
    image: event.image,
  });
}

export default async function EventPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const event = eventBySlug(slug);
  if (!event) notFound();
  const t = dictionary;
  const name = event.name;
  const upcoming = isUpcoming(event.date);
  const hasMedia = event.photos.length > 0 || (event.videos?.length ?? 0) > 0;
  // Search engines reject Event markup without a location, so it is only emitted once the venue is on file.
  // Only what we know goes in: there is no time or street address on file.
  const jsonLd = event.venue
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name,
        startDate: event.date,
        url: `${siteUrl}${eventHref(slug)}`,
        inLanguage: "da",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: event.venue },
        ...(event.summary && { description: event.summary }),
        ...(event.image && !event.image.endsWith(".svg") && { image: `${siteUrl}${event.image}` }),
        organizer: { "@type": "Organization", name: "Toppenberg & Niemann", url: siteUrl },
      }
    : null;
  return (
    <main className="isolate w-full">
      {event.effect === "snow" && <SnowBackground />}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <section className="frame flex flex-col gap-8 pb-16 pt-16 sm:pb-24 sm:pt-24">
        <p className="font-display font-bold text-signal">
          {upcoming ? t.eventPage.upcoming : t.eventPage.past}
        </p>
        <h1 className="step-head max-w-[24ch] text-balance">
          {name}
        </h1>
        <div className="flex flex-col gap-1">
          <p className="step-lead capitalize">{formatEventDate(event.date)}</p>
          {upcoming && <p className="step-lead text-muted-foreground">{t.eventPage.daysUntil(daysUntil(event.date))}</p>}
          {event.venue && <p className="step-lead text-muted-foreground">{event.venue}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {upcoming && event.ticketUrl && (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-umami-event="event-tickets"
              data-umami-event-name={slug}
              className="inline-flex h-14 items-center bg-signal px-6 font-display font-bold text-ink transition-transform active:scale-[0.98]"
            >
              {t.eventPage.tickets}
            </a>
          )}
          {upcoming && (
            <>
              <p className="max-w-[32ch]">{t.eventPage.follow}</p>
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                data-umami-event="event-instagram"
                data-umami-event-name={slug}
                className="inline-flex h-14 items-center bg-surface-2 px-6 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal"
              >
                {t.eventPage.followCta}
              </a>
            </>
          )}
          {upcoming && event.facebookUrl && (
            <a
              href={event.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-umami-event="event-facebook"
              data-umami-event-name={slug}
              className="inline-flex h-14 items-center bg-surface-2 px-6 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal"
            >
              {t.eventPage.facebook}
            </a>
          )}
          {event.aftermovie && (
            <AftermovieButton src={event.aftermovie} poster={posters[event.aftermovie]} name={name} />
          )}
        </div>
        {event.summary && <EventSummary summary={event.summary} />}
      </section>

      {event.image && (
        <section className="frame pb-16 sm:pb-24">
          {/* The picture is a portrait (A4) poster: shown whole, never cropped. */}
          <div className="tn-placeholder relative mx-auto aspect-[1500/2122] w-full max-w-xl overflow-hidden">
            <Image
              src={event.image}
              alt={t.eventPage.imageAlt(name)}
              fill
              priority
              className="object-contain"
              sizes="(min-width: 640px) 576px, 100vw"
            />
          </div>
        </section>
      )}

      {hasMedia && (
        <section className="frame flex flex-col gap-8 overflow-x-clip bg-surface py-20 sm:py-28">
          <EventMedia event={event} name={name} eager />
        </section>
      )}

      {!upcoming && (
        <section className="frame py-16">
          <Link
            href={`${paths.home}#events`}
            className="font-display text-lg font-bold underline underline-offset-4 hover:text-signal"
          >
            {t.eventPage.allEvents}
          </Link>
        </section>
      )}
      <ContactCTA />
    </main>
  );
}
