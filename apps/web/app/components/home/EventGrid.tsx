import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "../../lib/dictionary";
import { formatEventDate } from "../../lib/event-dates";
import { coverOf, eventName, splitEvents } from "../../lib/events";
import { eventHref, type Lang } from "../../lib/i18n";

// Every past event as a card: its picture, its name and date, one click to the whole gallery.
// An event without real pictures yet shows the placeholder.
export function EventGrid({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const cards = splitEvents().past.map((event) => ({ event, cover: coverOf(event) }));
  return (
    <section id="events" className="frame scroll-mt-16 py-20 sm:py-28">
      <h2 className="step-head pb-10 sm:pb-14">{t.home.events.heading}</h2>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
        {cards.map(({ event, cover }, i) => {
          const name = eventName(event, lang);
          const summary = event.summary?.[lang];
          return (
            <li key={event.slug}>
              <Link
                href={eventHref(lang, event.slug)}
                data-umami-event="event-card"
                data-umami-event-name={event.slug}
                className="group flex h-full flex-col bg-surface transition-colors hover:bg-surface-2"
              >
                <span className="tn-placeholder relative block aspect-[4/3] overflow-hidden">
                  <Image
                    src={cover}
                    alt={name}
                    fill
                    loading={i < 3 || cover === "/placeholder.svg" ? "eager" : "lazy"}
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                </span>
                <span className="flex flex-col gap-2 p-6">
                  <span className="font-display text-xl font-bold leading-tight group-hover:text-signal">{name}</span>
                  <span className="text-muted-foreground">{formatEventDate(lang, event.date, "short")}</span>
                  {summary && <span className="pt-1">{summary}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
