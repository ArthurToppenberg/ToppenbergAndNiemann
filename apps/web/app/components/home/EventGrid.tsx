import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "../../lib/dictionary";
import { formatEventDate } from "../../lib/event-dates";
import { coverOf, eventName, splitEvents, type EventItem } from "../../lib/events";
import { eventHref, type Lang } from "../../lib/i18n";

type Card = { event: EventItem; cover: string };

// All events as cards in two clearly titled groups: first the upcoming ones (with their poster), then the
// previous ones (with a photo from the night). Each card shows its picture, name and date, one click to the event page.
// An event without a picture yet shows the placeholder.
export function EventGrid({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const { upcoming, past } = splitEvents();
  const upcomingCards = upcoming.map((event) => ({ event, cover: event.image ?? coverOf(event) }));
  const pastCards = past.map((event) => ({ event, cover: coverOf(event) }));
  const hasUpcoming = upcomingCards.length > 0;
  return (
    <section id="events" className="frame scroll-mt-16 py-20 sm:py-28">
      {hasUpcoming && (
        <div>
          <h2 className="step-head pb-10 sm:pb-14">{t.home.events.upcoming}</h2>
          <CardList cards={upcomingCards} lang={lang} eagerFrom={0} />
        </div>
      )}
      <div id="past-events" className={`scroll-mt-16 ${hasUpcoming ? "pt-20 sm:pt-28" : ""}`}>
        <h2 className="step-head pb-10 sm:pb-14">{t.home.events.past}</h2>
        <CardList cards={pastCards} lang={lang} eagerFrom={hasUpcoming ? -1 : 0} />
      </div>
    </section>
  );
}

function CardList({ cards, lang, eagerFrom }: { cards: Card[]; lang: Lang; eagerFrom: number }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
      {cards.map(({ event, cover }, i) => {
        const name = eventName(event, lang);
        const summary = event.summary?.[lang];
        const eager = eagerFrom >= 0 && i < 3;
        return (
          <li key={event.slug}>
            <Link
              href={eventHref(lang, event.slug)}
              data-umami-event="event-card"
              data-umami-event-name={event.slug}
              className="group flex h-full flex-col bg-surface-2 transition-colors hover:bg-surface-3"
            >
              <span className="tn-placeholder relative block aspect-[4/3] overflow-hidden">
                <Image
                  src={cover}
                  alt={name}
                  fill
                  loading={eager || cover === "/placeholder.svg" ? "eager" : "lazy"}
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
  );
}
