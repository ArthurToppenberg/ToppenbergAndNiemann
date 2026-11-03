import Image from "next/image";
import Link from "next/link";
import { getDictionary } from "../../lib/dictionary";
import { href, type Lang } from "../../lib/i18n";

// Prints dropped on a field of colour. They overlap each other, never the headline, and
// straighten up when pointed at.
const prints = [
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_064.jpg", pos: "right-[4%] top-[34%] w-[46%] sm:right-[3%] sm:top-[6%] sm:w-[22vw]", rot: "-rotate-[8deg]", n: 1 },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_028.jpg", pos: "right-[32%] top-[42%] w-[44%] sm:right-[15%] sm:top-[30%] sm:w-[24vw]", rot: "rotate-[6deg]", n: 2 },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_040.jpg", pos: "bottom-[5%] right-[3%] hidden w-[15vw] sm:block", rot: "-rotate-[3deg]", n: 3 },
];

export function GalleryPrints({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const { gallery } = t.home;
  return (
    <section className="frame relative flex min-h-[78svh] flex-col justify-between gap-12 overflow-hidden bg-surface-2 pb-24 pt-12 sm:min-h-svh sm:pb-32 sm:pt-16">
      <h2
        data-reveal
        className="step-giant max-w-[8ch] sm:max-w-none"
      >
        {gallery.lines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h2>
      <div aria-hidden={false} className="pointer-events-none absolute inset-0">
        {prints.map((p) => (
          <div
            key={p.src}
            data-reveal
            style={{ "--d": `${p.n * 120}ms` } as React.CSSProperties}
            className={`pointer-events-auto absolute ${p.pos}`}
          >
            <div
              className={`relative aspect-[3/4] border-8 border-bone transition-transform duration-200 hover:z-10 hover:rotate-0 ${p.rot}`}
            >
              <Image
                src={p.src}
                alt={gallery.printAlt(p.n)}
                fill
                className="object-cover"
                sizes="(min-width: 640px) 26vw, 44vw"
              />
            </div>
          </div>
        ))}
      </div>
      <div className="relative flex flex-col gap-4 sm:max-w-sm">
        <p>{gallery.sentence}</p>
        <Link
          href={href(lang, "events")}
          className="inline-flex h-14 w-fit items-center bg-signal px-6 font-display font-bold text-ink transition-transform active:scale-[0.98]"
        >
          {t.home.seeEvents}
        </Link>
      </div>
    </section>
  );
}
