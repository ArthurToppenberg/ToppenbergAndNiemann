import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AftermovieButton } from "../../components/AftermovieButton";
import { ContactCTA } from "../../components/ContactCTA";
import { EventMedia } from "../../components/EventMedia";
import { getDictionary } from "../../lib/dictionary";
import { eventName, posters, splitEvents } from "../../lib/events";
import { eventHref, isLang } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/events">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { eventsPage } = getDictionary(lang);
  return pageMetadata(lang, "events", { title: eventsPage.title, description: eventsPage.description });
}

// An event moves onto this page the day after it happens, so the page is rebuilt hourly.
export const revalidate = 3600;

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default async function EventsPage({ params }: PageProps<"/[lang]/events">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { past: events } = splitEvents();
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
        const { aftermovie } = event;
        const name = eventName(event, lang);
        return (
          <section
            key={event.slug}
            id={slugify(name)}
            className={`frame flex scroll-mt-16 flex-col gap-8 py-16 sm:py-24 ${
              eventIndex % 2 === 0 ? "bg-surface" : "bg-surface-2"
            }`}
          >
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <h2 data-reveal className="step-head max-w-[22ch] text-balance">
                <Link href={eventHref(lang, event.slug)} aria-label={`${t.eventsPage.viewEvent}: ${name}`} className="hover:text-signal">
                  {name}
                </Link>
              </h2>
              {aftermovie && <AftermovieButton src={aftermovie} poster={posters[aftermovie]} name={name} lang={lang} />}
            </div>
            <EventMedia event={event} name={name} lang={lang} eager={eventIndex === 0} />
          </section>
        );
      })}
      <ContactCTA lang={lang} />
    </main>
  );
}
