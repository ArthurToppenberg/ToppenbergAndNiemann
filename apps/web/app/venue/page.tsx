import type { Metadata } from "next";
import Link from "next/link";
import { dictionary } from "../lib/dictionary";
import { pageMetadata } from "../lib/metadata";
import { paths } from "../lib/routes";

// Left out of the sitemap and not indexed, like the venue pages it links to.
export const metadata: Metadata = {
  ...pageMetadata(paths.venues, dictionary.venuesPage),
  robots: { index: false },
};

// Every venue we have a 3D model of.
const venues = [{ href: paths.saxen, name: dictionary.saxen.name, place: dictionary.saxen.place }];

export default function VenuesPage() {
  return (
    <main className="w-full">
      <section className="frame py-20 sm:py-28">
        <h1 className="step-head pb-10 sm:pb-14">{dictionary.venuesPage.title}</h1>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
          {venues.map((venue) => (
            <li key={venue.href}>
              <Link
                href={venue.href}
                data-umami-event="venue-card"
                data-umami-event-name={venue.name}
                className="group flex h-full flex-col gap-2 bg-surface-2 p-6 transition-colors hover:bg-surface-3"
              >
                <span className="font-display text-xl font-bold leading-tight group-hover:text-signal">{venue.name}</span>
                <span className="text-muted-foreground">{venue.place}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
