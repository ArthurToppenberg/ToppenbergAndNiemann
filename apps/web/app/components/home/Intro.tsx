import Image from "next/image";
import Link from "next/link";
import { AftermovieButton } from "../AftermovieButton";
import { dictionary } from "../../lib/dictionary";
import { eventBySlug, posters } from "../../lib/events";
import { paths } from "../../lib/routes";
import { type Entry, socialProof } from "../../lib/proof";
import { PlaceholderMark } from "./PlaceholderMark";

// Three prints dropped on top of each other, each a little crooked. `focus` is where the 3:4 print is cut out of the photo.
// Positions are percentages of the square the collage sits in, so it scales with its column.
const prints = [
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_064.jpg", pos: "right-0 top-0 w-[46%]", rot: "-rotate-[8deg]", z: "z-10", focus: "object-center", n: 1 },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_089.jpg", pos: "left-0 top-[31%] w-[52%]", rot: "rotate-[5deg]", z: "z-20", focus: "object-[40%_50%]", n: 2 },
  { src: "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_027.jpg", pos: "bottom-0 right-[3%] w-[32%]", rot: "-rotate-[3deg]", z: "z-30", focus: "object-center", n: 3 },
];

// A proof line, with its `shine` phrase glittering.
function proofText(line: Entry) {
  const text = line.text;
  const shine = line.shine;
  const at = shine ? text.indexOf(shine) : -1;
  if (!shine || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="glimmer">{shine}</span>
      {text.slice(at + shine.length)}
    </>
  );
}

// A proof line that opens an aftermovie when it has one.
export function ProofLine({ line }: { line: Entry }) {
  const text = proofText(line);
  const event = line.aftermovie ? eventBySlug(line.aftermovie) : undefined;
  if (line.scrollTo && !event?.aftermovie) {
    return (
      <a
        href={`#${line.scrollTo}`}
        data-umami-event="proof-scroll"
        data-umami-event-name={line.scrollTo}
        className="underline decoration-signal/60 underline-offset-4 transition-colors hover:text-signal hover:decoration-signal"
      >
        {text}
      </a>
    );
  }
  if (!event?.aftermovie) return <>{text}</>;
  return (
    <AftermovieButton src={event.aftermovie} poster={posters[event.aftermovie]} name={event.name}>
      {text}
    </AftermovieButton>
  );
}

// The top of the home page: what we do and what it costs on the left, a collage of our nights on the
// right (under the text on a phone), then straight on to the packages.
export function Intro() {
  const t = dictionary;
  return (
    <section className="frame grid items-center gap-16 overflow-x-clip py-20 sm:py-28 lg:grid-cols-2 lg:gap-12">
      <div className="flex flex-col gap-8">
        <h1 className="flex flex-col gap-3">
          <span className="font-display font-bold text-signal">{t.home.intro.kicker}</span>
          <span className="step-head max-w-[24ch] text-balance">{t.home.intro.heading}</span>
        </h1>
        <p className="step-lead max-w-[56ch] text-muted-foreground">{t.home.intro.line}</p>
        <div className="flex flex-wrap gap-4 pt-2">
          <a
            href="#pakker"
            className="inline-flex h-14 items-center bg-signal px-6 font-display font-bold text-ink transition-transform active:scale-[0.98]"
          >
            {t.home.intro.seePackages}
          </a>
          <Link
            href={paths.contact}
            data-umami-event="hero-get-quote"
            className="inline-flex h-14 items-center bg-surface-2 px-6 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal"
          >
            {t.nav.getQuote}
          </Link>
        </div>
        {socialProof.length > 0 && (
          <ul className="flex max-w-[56ch] flex-col gap-2 font-display font-bold">
            {socialProof.map((line) => (
              <li key={line.text}>
                <PlaceholderMark show={line.placeholder} label={t.home.placeholderLabel}>
                  <ProofLine line={line} />
                </PlaceholderMark>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="relative mx-auto aspect-square w-full max-w-md lg:max-w-none">
        {prints.map((p) => (
          <div key={p.src} className={`absolute ${p.pos} ${p.z}`}>
            <div
              className={`tn-placeholder relative aspect-[3/4] border-[10px] border-bone shadow-[0_10px_30px_rgba(0,0,0,0.45)] ${p.rot}`}
            >
              <Image
                src={p.src}
                alt={t.home.intro.printAlt(p.n)}
                fill
                priority
                className={`object-cover ${p.focus}`}
                sizes="(min-width: 1024px) 28vw, 45vw"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
