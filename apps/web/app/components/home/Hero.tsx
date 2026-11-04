import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "../../lib/dictionary";
import { href, type Lang } from "../../lib/i18n";
import { HeroVideo } from "../HeroVideo";
import { Monument } from "../Monument";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

// One screen of tiles on 8px gaps. The name is the band across the top: the yellow name-plate
// blown up to the width of the page. Everything else is small, so the name carries the screen.
const tile = "relative overflow-hidden";
const railTones = [
  "bg-bone text-ink",
  "bg-[#cfcdc3] text-ink",
  "bg-[#9a988e] text-ink",
  "bg-surface-3 text-foreground",
];

export function Hero({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const otherLang: Lang = lang === "da" ? "en" : "da";
  const nav = [
    { label: t.nav.about, to: href(lang, "about") },
    { label: t.nav.catalog, to: href(lang, "catalog") },
    { label: t.nav.events, to: href(lang, "events") },
  ];
  // Where each rail tile lands: the matching section of the equipment page.
  const partTo = [
    `${href(lang, "catalog")}#stage`,
    `${href(lang, "catalog")}#lighting`,
    `${href(lang, "catalog")}#sound`,
    `${href(lang, "catalog")}#configurations`,
  ];
  return (
    <section className="grid gap-2 bg-background p-2 lg:h-[calc(100svh-var(--banner-h,0px))] lg:min-h-[40rem] lg:grid-rows-[auto_4rem_minmax(0,1fr)]">
      <div data-reveal="fade" data-logo-band className={`${tile} @container bg-signal text-ink`}>
        <div className="px-[1.6cqw] py-[1.7cqw]">
          <Monument as="h1" />
        </div>
      </div>

      <nav
        aria-label="Toppenberg & Niemann"
        className="grid grid-cols-2 gap-2 font-display text-base font-bold lg:grid-cols-4"
      >
        {nav.map((item, i) => (
          <Link
            key={item.to}
            href={item.to}
            data-reveal="fade"
            style={d(80 + i * 60)}
            className="flex h-16 items-start bg-surface-2 p-4 transition-colors hover:bg-surface-3 hover:text-signal"
          >
            {item.label}
          </Link>
        ))}
        <Link
          href={href(otherLang, "home")}
          hrefLang={otherLang}
          lang={otherLang}
          data-umami-event="language-switch"
          data-umami-event-from={lang}
          data-umami-event-to={otherLang}
          aria-label={t.nav.switchAria}
          data-reveal="fade"
          style={d(260)}
          className="flex h-16 items-start bg-surface-2 p-4 transition-colors hover:bg-surface-3 hover:text-signal"
        >
          {t.nav.switchLabel}
        </Link>
      </nav>

      <div className="grid min-h-0 gap-2 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-2 lg:order-1 lg:col-span-2 lg:grid-cols-1 lg:grid-rows-[minmax(0,1fr)_auto]">
          <div data-reveal="fade" style={d(300)} className={`${tile} aspect-[3/4] lg:aspect-auto`}>
            <Image
              src="/events/kampsax-sommerfest-2026/photos/toppenbergDJ.jpg"
              alt={t.home.hero.portraitAlt}
              fill
              priority
              className="object-cover object-[38%_50%]"
              sizes="(min-width: 1024px) 18vw, 50vw"
            />
          </div>
          <ul
            data-reveal="fade"
            style={d(360)}
            className="flex flex-col justify-end gap-1 bg-surface-2 p-4 font-display text-base font-medium"
          >
            {t.home.hero.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>

        <p
          className="order-first bg-background p-5 font-display text-2xl font-bold leading-[1.1] tracking-[-0.02em] lg:hidden"
        >
          {t.home.hero.statement}
        </p>
        <div className={`${tile} order-first aspect-[4/3] lg:order-2 lg:col-span-8 lg:aspect-auto`}>
          <HeroVideo
            src="/hero/hero-av1.mp4"
            type='video/mp4; codecs="av01.0.08M.10"'
            poster="/hero/hero-poster.jpg"
            className="absolute inset-0 size-full object-cover"
          />
          <p
            data-reveal="fade"
            style={d(420)}
            className="absolute bottom-0 left-0 hidden max-w-[22ch] p-6 font-display text-[clamp(1.625rem,2.5vw,2.25rem)] font-bold leading-[1.08] tracking-[-0.02em] text-white lg:block"
          >
            {t.home.hero.statement}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:order-3 lg:col-span-2 lg:flex lg:flex-col">
          {t.home.hero.parts.map((part, i) => (
            <Link
              key={part.name}
              href={partTo[i]}
              data-reveal="fade"
              style={d(480 + i * 70)}
              className={`${railTones[i]} group flex min-h-24 flex-col justify-end p-4 transition-[filter] hover:brightness-95 lg:min-h-0 lg:flex-1`}
            >
              <span className="step-lead font-display font-bold">{part.name}</span>
            </Link>
          ))}
          <Link
            href={href(lang, "events")}
            data-reveal="fade"
            style={d(800)}
            className="on-signal group col-span-2 flex min-h-20 items-center justify-between gap-3 bg-signal p-4 font-display text-lg font-bold text-ink transition-[filter] hover:brightness-95 lg:min-h-0 lg:flex-1"
          >
            {t.home.seeEvents}
            <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
