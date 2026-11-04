import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatEventDate } from "../lib/event-dates";
import { getDictionary } from "../lib/dictionary";
import { eventName, type EventItem } from "../lib/events";
import { eventHref, type Lang } from "../lib/i18n";

/** Height of the bar. The home hero subtracts it from its full-screen height (see Hero.tsx). */
export const BANNER_HEIGHT = "2.5rem";

// A slim bar above the header listing every upcoming event, soonest first. It renders nothing when
// no event is coming up, and scrolls sideways rather than wrapping so its height never changes.
export function UpcomingBanner({ lang, events }: { lang: Lang; events: EventItem[] }) {
  if (events.length === 0) return null;
  const t = getDictionary(lang).upcoming;
  return (
    <aside aria-label={t.aria} className="on-signal bg-signal text-ink" style={{ height: BANNER_HEIGHT }}>
      <div className="frame flex h-full items-center gap-x-6 overflow-x-auto whitespace-nowrap font-display text-sm font-bold">
        <span className="shrink-0 uppercase tracking-wider">{t.label}</span>
        {events.map((event) => (
          <Link
            key={event.slug}
            href={eventHref(lang, event.slug)}
            data-umami-event="upcoming-banner"
            data-umami-event-name={event.slug}
            className="inline-flex shrink-0 items-center gap-2 underline-offset-4 hover:underline"
          >
            {eventName(event, lang)}
            <span className="font-medium">{formatEventDate(lang, event.date, "short")}</span>
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        ))}
      </div>
    </aside>
  );
}
