import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContactCTA } from "../components/ContactCTA";
import { CardList } from "../components/home/EventGrid";
import { ProofLine } from "../components/home/Intro";
import { PlaceholderMark } from "../components/home/PlaceholderMark";
import { Testimonials } from "../components/home/Testimonials";
import { dictionary } from "../lib/dictionary";
import { type DjPhoto, djBio, djFacts, djName, djPhotos, djPhotoSrc } from "../lib/dj";
import { coverOf, splitEvents } from "../lib/events";
import { pageMetadata } from "../lib/metadata";
import { socialProof } from "../lib/proof";
import { paths } from "../lib/routes";

export function generateMetadata(): Metadata {
  const { djPage } = dictionary;
  return pageMetadata(paths.dj, { title: djPage.title, description: djPage.description });
}

// The DJ page: who plays, proof they can fill a dance floor (crowds, events played, what organisers
// say: the same quotes as on the home page). The events are every past event in events.json. All content lives in app/lib/dj.ts; placeholders show on the dev server only.
export default function DjPage() {
  const t = dictionary;
  const label = t.home.placeholderLabel;
  // The first two photos sit at the top as prints; any more form the gallery further down.
  const topPhotos = djPhotos.slice(0, 2);
  const morePhotos = djPhotos.slice(2);
  // The DJ has played every event on the site: all past ones count.
  const played = splitEvents().past;

  return (
    <main className="w-full">
      <section className="frame grid items-center gap-16 overflow-x-clip py-20 sm:py-28 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col gap-8">
          <h1 className="step-head text-balance">
            <PlaceholderMark show={djName.placeholder} label={label}>
              {djName.text}
            </PlaceholderMark>
          </h1>
          {djBio.map((line) => (
            <p key={line.text} className="step-lead max-w-[56ch] text-muted-foreground">
              <PlaceholderMark show={line.placeholder} label={label}>
                {line.text}
              </PlaceholderMark>
            </p>
          ))}
          {socialProof.length > 0 && (
            <ul className="flex max-w-[56ch] flex-col gap-2 font-display font-bold">
              {socialProof.map((line) => (
                <li key={line.text}>
                  <PlaceholderMark show={line.placeholder} label={label}>
                    <ProofLine line={line} />
                  </PlaceholderMark>
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2">
            <Link
              href={paths.contact}
              data-umami-event="dj-get-quote"
              className="inline-flex h-14 items-center bg-signal px-6 font-display font-bold text-ink transition-transform active:scale-[0.98]"
            >
              {t.djPage.book}
            </Link>
          </div>
        </div>
        {topPhotos.length > 0 && <Prints photos={topPhotos} />}
      </section>

      {djFacts.length > 0 && (
        <section className="frame bg-surface py-20 sm:py-28">
          <h2 className="step-head pb-10 sm:pb-14">{t.djPage.facts}</h2>
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
            {djFacts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-2 bg-surface-2 p-6">
                <dt className="text-muted-foreground">{fact.label}</dt>
                <dd className="font-display text-xl font-bold leading-tight">
                  <PlaceholderMark show={fact.placeholder} label={label}>
                    {fact.value}
                  </PlaceholderMark>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {played.length > 0 && (
        <section className="frame py-20 sm:py-28">
          <h2 className="step-head pb-10 sm:pb-14">{t.djPage.playedAt}</h2>
          <CardList cards={played.map((event) => ({ event, cover: coverOf(event) }))} eagerFrom={-1} />
        </section>
      )}

      <Testimonials />

      {morePhotos.length > 0 && (
        <section className="frame py-20 sm:py-28">
          <h2 className="step-head pb-10 sm:pb-14">{t.djPage.photos}</h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
            {morePhotos.map((photo) => (
              <li key={photo.file}>
                <Photo photo={photo} aspect="aspect-[4/5]" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <ContactCTA />
    </main>
  );
}

// The top photos as prints dropped on the table, like the collage on the home page: a tall one at the back
// on the right, a wide one in front on the left, each a little crooked, with a white border that carries the
// photographer's name. Positions are percentages of the square the prints sit in, so it scales with its column.
const printLayout = [
  { pos: "left-0 bottom-[4%] w-[66%]", rot: "-rotate-[4deg]", z: "z-20", aspect: "aspect-[3/2]" },
  { pos: "right-[2%] top-0 w-[46%]", rot: "rotate-[5deg]", z: "z-10", aspect: "aspect-[3/4]" },
];

function Prints({ photos }: { photos: DjPhoto[] }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-md lg:max-w-none">
      {photos.slice(0, printLayout.length).map((photo, i) => {
        const p = printLayout[i];
        return (
          <figure key={photo.file} className={`absolute ${p.pos} ${p.z}`}>
            <div
              className={`flex flex-col bg-bone p-2 shadow-[0_14px_40px_rgba(0,0,0,0.5)] sm:p-3 ${p.rot}`}
            >
              <span className={`tn-placeholder relative block overflow-hidden ${p.aspect}`}>
                <Image
                  src={djPhotoSrc(photo)}
                  alt={photo.alt ?? dictionary.djPage.photoAlt}
                  fill
                  priority
                  className="object-cover"
                  style={photo.focus ? { objectPosition: photo.focus } : undefined}
                  sizes="(min-width: 1024px) 34vw, 66vw"
                />
              </span>
              <figcaption className="h-6 pt-1.5 text-right text-xs text-ink/60 sm:h-8 sm:pt-2.5">
                {photo.credit && dictionary.djPage.photoBy(photo.credit)}
              </figcaption>
            </div>
          </figure>
        );
      })}
    </div>
  );
}

// A photo cut to a fixed shape, so photos of any size line up; the photographer underneath when known.
function Photo({ photo, aspect, sizes, priority }: { photo: DjPhoto; aspect: string; sizes: string; priority?: boolean }) {
  return (
    <figure className="flex flex-col gap-2">
      <span className={`tn-placeholder relative block overflow-hidden ${aspect}`}>
        <Image
          src={djPhotoSrc(photo)}
          alt={photo.alt ?? dictionary.djPage.photoAlt}
          fill
          priority={priority}
          className="object-cover"
          style={photo.focus ? { objectPosition: photo.focus } : undefined}
          sizes={sizes}
        />
      </span>
      {photo.credit && (
        <figcaption className="text-sm text-muted-foreground">{dictionary.djPage.photoBy(photo.credit)}</figcaption>
      )}
    </figure>
  );
}
