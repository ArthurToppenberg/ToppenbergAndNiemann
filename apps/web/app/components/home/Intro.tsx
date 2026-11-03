import Image from "next/image";
import { getDictionary } from "../../lib/dictionary";
import type { Lang } from "../../lib/i18n";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

// The heading is a large caption to the picture: it sits in the top third and the
// photograph begins just under it and runs off the bottom of the screen.
export function Intro({ lang }: { lang: Lang }) {
  const { intro } = getDictionary(lang).home;
  return (
    <section className="flex flex-col gap-10 pt-24 sm:pt-32">
      <div className="frame flex flex-col gap-7">
        <h2
          data-reveal
          className="max-w-[16ch] font-display text-[clamp(3rem,6.5vw,6rem)] font-bold leading-[0.95] tracking-[-0.035em] text-balance"
        >
          {intro.heading}
        </h2>
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-12">
          <p data-reveal style={d(120)} className="step-small max-w-[28ch]">
            {intro.captionA}
          </p>
          <p data-reveal style={d(200)} className="step-small max-w-[28ch]">
            {intro.captionB}
          </p>
        </div>
      </div>
      <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[21/9]">
        <Image
          src="/gear/lights/kampsax-sommerfest.jpeg"
          alt={intro.imageAlt}
          fill
          className="object-cover"
          sizes="100vw"
        />
      </div>
    </section>
  );
}
