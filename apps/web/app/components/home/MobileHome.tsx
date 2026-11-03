import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "../../lib/dictionary";
import { href, type Lang } from "../../lib/i18n";

// The phone's version of the front page: a plain, top-to-bottom page. A picture and the promise,
// one action, then what we bring, how it goes, and where to see more. It is shown below the `lg`
// breakpoint only; from `lg` up the tile layout in the other home components takes over. The contact
// section and the footer are shared by both and live outside this component.

const stepPhotos = [
  "/gear/truss/large-virtural-stage.jpg",
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_049.jpg",
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_010.jpg",
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_100.jpg",
];

const eventPhotos = [
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_064.jpg",
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_028.jpg",
];

// Where each group of the rig lands on the equipment page.
const rigAnchors = ["stage", "lighting", "sound"];

const button =
  "inline-flex h-14 w-full items-center justify-between gap-4 px-6 font-display font-bold transition-transform active:scale-[0.98]";

export function MobileHome({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const { hero, intro, rig, how, gallery } = t.home;
  const catalog = href(lang, "catalog");

  return (
    <div className="lg:hidden">
      <section className="flex flex-col bg-background">
        <div className="relative aspect-[4/3] max-h-[55svh] w-full overflow-hidden bg-surface-2">
          <Image
            src="/hero/hero-poster.jpg"
            alt={hero.portraitAlt}
            fill
            loading="eager"
            fetchPriority="high"
            className="object-cover"
            sizes="100vw"
          />
        </div>
        <div className="frame flex flex-col gap-8 pb-12 pt-8">
          <h1 className="step-head max-w-[16ch] text-balance">{hero.statement}</h1>
          <div className="flex flex-col gap-3">
            <Link
              href={href(lang, "contact")}
              data-umami-event="hero-get-quote"
              className={`${button} on-signal bg-signal text-ink`}
            >
              {t.nav.getQuote}
              <ArrowRight className="size-5 shrink-0" />
            </Link>
            <Link href={catalog} className={`${button} bg-surface-2`}>
              {t.nav.catalog}
              <ArrowRight className="size-5 shrink-0" />
            </Link>
          </div>
        </div>
        <ul className="frame flex flex-wrap gap-x-6 gap-y-1 bg-surface py-6 font-display text-base font-medium">
          {hero.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-8 pt-14">
        <div className="frame flex flex-col gap-5">
          <h2 className="step-head max-w-[16ch] text-balance">{intro.heading}</h2>
          <p className="max-w-[36rem]">{intro.captionA}</p>
          <p className="max-w-[36rem]">{intro.captionB}</p>
        </div>
        <div className="relative aspect-[4/3] max-h-[50svh] w-full overflow-hidden">
          <Image
            src="/gear/lights/kampsax-sommerfest.jpeg"
            alt={intro.imageAlt}
            fill
            className="object-cover"
            sizes="100vw"
          />
        </div>
      </section>

      <section className="frame flex flex-col gap-6 py-14">
        <h2 className="step-head">{rig.heading}</h2>
        <ul className="flex flex-col gap-2">
          {rig.groups.map((group, i) => (
            <li key={group.name}>
              <Link
                href={`${catalog}#${rigAnchors[i]}`}
                className="flex items-center justify-between gap-4 bg-surface-2 p-5 transition-colors active:bg-surface-3"
              >
                <span className="flex flex-col gap-1">
                  <span className="step-lead font-display font-bold">{group.name}</span>
                  <span className="max-w-[36rem]">{group.summary}</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-signal" />
              </Link>
            </li>
          ))}
        </ul>
        <Link href={catalog} className={`${button} bg-signal text-ink on-signal`}>
          {rig.allGear}
          <ArrowRight className="size-5 shrink-0" />
        </Link>
      </section>

      <section className="frame flex flex-col gap-10 bg-surface py-14">
        <h2 className="step-head max-w-[16ch] text-balance">{how.heading}</h2>
        <ol className="flex flex-col gap-10">
          {how.steps.map((step, i) => (
            <li key={step.lead} className="flex flex-col gap-4">
              <div className="relative aspect-[16/10] max-h-[45svh] w-full overflow-hidden bg-surface-2">
                <Image
                  src={stepPhotos[i]}
                  alt={step.alt}
                  fill
                  className="object-cover"
                  sizes="100vw"
                />
              </div>
              <p className="max-w-[36rem]">
                <strong className="font-semibold">{step.lead}</strong> {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="frame flex flex-col gap-6 bg-surface-2 py-14">
        <h2 className="step-head">{t.nav.events}</h2>
        <p className="max-w-[36rem]">{gallery.sentence}</p>
        <div className="grid grid-cols-2 gap-2">
          {eventPhotos.map((src, i) => (
            <div key={src} className="relative aspect-[3/4] overflow-hidden">
              <Image
                src={src}
                alt={gallery.printAlt(i + 1)}
                fill
                className="object-cover"
                sizes="50vw"
              />
            </div>
          ))}
        </div>
        <Link href={href(lang, "events")} className={`${button} bg-signal text-ink on-signal`}>
          {t.home.seeEvents}
          <ArrowRight className="size-5 shrink-0" />
        </Link>
      </section>
    </div>
  );
}
