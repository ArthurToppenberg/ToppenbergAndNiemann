import Image from "next/image";
import Link from "next/link";
import { dictionary } from "../../lib/dictionary";
import { behindTheScenes } from "../../lib/proof";
import { paths } from "../../lib/routes";
import { PlaceholderMark } from "./PlaceholderMark";

// Photos of how we work, between the events and what organisers say. Hidden while there are none
// (see app/lib/proof.ts).
export function BehindTheScenes() {
  if (behindTheScenes.length === 0) return null;
  const t = dictionary.home;
  return (
    <section id="bag-scenen" className="frame scroll-mt-16 bg-surface py-20 sm:py-28">
      <h2 className="step-head pb-4">{t.behindTheScenes.heading}</h2>
      <p className="step-lead max-w-2xl pb-10 text-muted-foreground sm:pb-14">
        <PlaceholderMark show={behindTheScenes.some((p) => p.placeholder)} label={t.placeholderLabel}>
          {t.behindTheScenes.lead}
        </PlaceholderMark>
      </p>
      <ul className="grid gap-3 grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {behindTheScenes.map((photo, i) => (
          <li key={i} className="flex flex-col bg-surface-2">
            <span className="tn-placeholder relative block aspect-[3/4] overflow-hidden">
              <Image
                src={photo.src}
                alt={photo.caption}
                fill
                loading="lazy"
                className="object-cover"
                sizes="(min-width: 1024px) 25vw, 50vw"
              />
            </span>
            <p className="p-3 text-sm sm:p-5 sm:text-base">
              <PlaceholderMark show={photo.placeholder} label={t.placeholderLabel}>
                {photo.caption}
              </PlaceholderMark>
            </p>
          </li>
        ))}
      </ul>
      <p className="step-lead max-w-2xl pb-6 pt-10 text-muted-foreground sm:pt-14">{t.behindTheScenes.software}</p>
      <div className="flex flex-wrap gap-4">
        {[
          { href: paths.editor, label: dictionary.editor.title, event: "software-editor" },
          { href: paths.venues, label: dictionary.venuesPage.title, event: "software-venues" },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            data-umami-event={link.event}
            className="inline-flex h-14 items-center bg-surface-2 px-6 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
