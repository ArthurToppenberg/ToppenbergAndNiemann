import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "../../lib/dictionary";
import { coverOf, eventBySlug, eventName } from "../../lib/events";
import { sections } from "../../lib/gear";
import { eventHref, href, type Lang } from "../../lib/i18n";
import { packages } from "../../lib/packages";
import { priceNote } from "../../lib/proof";
import { PlaceholderMark } from "./PlaceholderMark";

// The packages we deliver, side by side: what each costs, who it is for and exactly what is in it.
// The full inventory sits underneath, collapsed, for anyone who wants the model names and specs.
export function Packages({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const p = t.home.packages;
  // Lights, truss and sound; the stages are the packages themselves.
  const inventory = sections.slice(1);
  return (
    <section id="pakker" className="frame scroll-mt-16 bg-surface py-20 sm:py-28">
      <h2 className="step-head pb-6">{p.heading}</h2>
      <div className="pb-10 sm:pb-14">
        {priceNote && (
          <p className="text-muted-foreground">
            <PlaceholderMark show={priceNote.placeholder} label={t.home.placeholderLabel}>
              {priceNote.text[lang]}
            </PlaceholderMark>
          </p>
        )}
      </div>
      <ul className="grid gap-6 md:grid-cols-2 lg:gap-10">
        {packages.map((pkg) => (
          <li key={pkg.slug} className="flex flex-col gap-8 bg-surface-2 p-6 sm:p-10">
            <div className="tn-placeholder relative -mx-6 -mt-6 aspect-[16/9] overflow-hidden sm:-mx-10 sm:-mt-10">
              <Image src={pkg.image} alt={pkg.name[lang]} fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-2xl font-bold leading-tight">{pkg.name[lang]}</h3>
              <p className="font-display text-lg font-bold text-signal">{pkg.price[lang]}</p>
              <p className="text-muted-foreground">{pkg.guests[lang]}</p>
              {pkg.draft && (
                <p className="w-fit border border-signal px-2 py-1 font-display text-sm font-bold text-signal">{p.draft}</p>
              )}
            </div>
            <div className="flex flex-col gap-4">
              <h4 className="font-display font-bold">{p.includes}</h4>
              <ul className="flex flex-col gap-3">
                {pkg.includes.map((item) => (
                  <li key={item.label.en} className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-baseline gap-x-2">
                    <Check className="size-4 translate-y-0.5 text-signal" aria-hidden />
                    <span>
                      {item.label[lang]}
                      {item.detail && <span className="text-muted-foreground">: {item.detail[lang]}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {pkg.specs.length > 0 && (
              <div className="flex flex-col gap-4">
                <h4 className="font-display font-bold">{p.specs}</h4>
                <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2">
                  {pkg.specs.map((spec) => (
                    <div key={spec.label.en} className="contents">
                      <dt className="text-muted-foreground">{spec.label[lang]}</dt>
                      <dd className={spec.placeholder ? "text-signal" : undefined}>{spec.value[lang]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {pkg.realLife.length > 0 && (
              <div className="flex flex-col gap-4">
                <h4 className="font-display font-bold">{p.realLife}</h4>
                <ul className="grid grid-cols-2 gap-4">
                  {pkg.realLife.map((entry, i) => {
                    if ("placeholder" in entry) {
                      return (
                        <li key={i} className="col-span-2">
                          <PlaceholderMark show label={t.home.placeholderLabel}>
                            {entry.label[lang]}
                          </PlaceholderMark>
                        </li>
                      );
                    }
                    // An event of ours: its cover photo and name; anything else: the link's own label and picture.
                    const event = "event" in entry ? eventBySlug(entry.event) : undefined;
                    const label = event ? p.photosFrom(eventName(event, lang)) : "label" in entry ? entry.label[lang] : "";
                    const image = event ? coverOf(event) : "image" in entry ? entry.image : undefined;
                    const link = event
                      ? { href: eventHref(lang, event.slug), external: false }
                      : { href: "url" in entry ? entry.url : "#", external: true };
                    const inner = (
                      <>
                        {image && (
                          <span className="tn-placeholder relative block aspect-[4/3] overflow-hidden">
                            <Image src={image} alt="" fill className="object-cover" sizes="(min-width: 768px) 20vw, 45vw" />
                          </span>
                        )}
                        <span className="block pt-2 text-base underline-offset-4 group-hover:underline">{label}</span>
                      </>
                    );
                    return (
                      <li key={i}>
                        {link.external ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-umami-event="package-photos-click"
                            data-umami-event-name={pkg.slug}
                            className="group block"
                          >
                            {inner}
                          </a>
                        ) : (
                          <Link
                            href={link.href}
                            data-umami-event="package-photos-click"
                            data-umami-event-name={pkg.slug}
                            className="group block"
                          >
                            {inner}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <Link
              href={`${href(lang, "contact")}?package=${pkg.slug}`}
              data-umami-event="package-quote-click"
              data-umami-event-name={pkg.slug}
              className="mt-auto inline-flex h-14 items-center justify-center bg-signal px-6 text-center font-display font-bold text-ink transition-transform active:scale-[0.98]"
            >
              {p.request(pkg.name[lang])}
            </Link>
          </li>
        ))}
      </ul>

      <details className="group mt-10 bg-surface-2 sm:mt-14">
        <summary className="flex min-h-16 cursor-pointer items-center px-6 sm:px-10 font-display font-bold marker:content-none hover:text-signal">
          {p.technical}
        </summary>
        <div className="grid gap-10 px-6 pb-10 pt-4 sm:grid-cols-3 sm:px-10">
          {inventory.map((section) => (
            <div key={section.title.en} className="flex flex-col gap-3">
              <h3 className="font-display font-bold">{section.title[lang]}</h3>
              <ul className="flex flex-col gap-3">
                {section.items.map((item) => {
                  const spec = item.specs?.[0];
                  return (
                    <li key={item.name.en} className="flex flex-col">
                      <span>
                        {item.name[lang]}
                        {item.quantity !== undefined && (
                          <span className="text-muted-foreground"> · {p.quantity(item.quantity)}</span>
                        )}
                      </span>
                      {spec && (
                        <span className="text-base text-muted-foreground">
                          {spec.label[lang]}: {spec.value[lang]}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
