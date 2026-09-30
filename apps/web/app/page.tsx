import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CatalogCard } from "./components/CatalogCard";
import { ContactCTA } from "./components/ContactCTA";
import { HeroVideo } from "./components/HeroVideo";
import { MotionDiv, MotionH1, MotionP, MotionSection } from "./components/motion";
import { Steps } from "./components/Steps";
import { catalog, commitments, events } from "./lib/catalog";

const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

export default function Home() {
  return (
    <main className="w-full">
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-black text-white">
        <HeroVideo
          src="/kampsax%20sommerfest%202026/aftermovie.mp4"
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-black/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/55 to-transparent" />

        <MotionSection
          className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pb-10 pt-32 sm:px-8 sm:pb-14"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          <MotionP className="eyebrow text-signal" variants={fadeInUp}>
            Stage · Lighting · Sound · Music
          </MotionP>
          <MotionH1
            className="text-balance font-display text-[clamp(3.5rem,min(13vw,14svh),9rem)] font-black uppercase leading-[0.86]"
            variants={fadeInUp}
          >
            <span className="sr-only">Toppenberg &amp; Niemann. </span>
            Stage, light, sound and music.{" "}
            <span className="text-signal">One team.</span>
          </MotionH1>
          <MotionP className="max-w-xl text-lg leading-relaxed text-white/85" variants={fadeInUp}>
            Tell us about the event. We build and run all of it, at one price,
            with one point of contact.
          </MotionP>
          <MotionDiv className="flex flex-wrap items-center gap-3" variants={fadeInUp}>
            <Link
              href="/contact"
              className="eyebrow inline-flex h-12 items-center gap-2 bg-signal px-6 text-ink transition-opacity hover:opacity-90"
            >
              Get a quote
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/catalog"
              className="eyebrow inline-flex h-12 items-center border border-white/40 px-6 transition-colors hover:bg-white/10"
            >
              What we bring
            </Link>
          </MotionDiv>
        </MotionSection>

        <div className="border-t border-white/15">
          <p className="eyebrow mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-1 px-5 py-4 text-white/70 sm:px-8">
            <span className="text-white/50">Recent events</span>
            {events.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <h2 className="text-balance max-w-3xl font-display text-5xl font-extrabold uppercase leading-[0.92] sm:text-7xl">
          You don&rsquo;t coordinate suppliers. You tell us about the event.
        </h2>
        <div className="mt-14 grid gap-10 border-t pt-10 md:grid-cols-3">
          {commitments.map((c) => (
            <div key={c.title} className="flex flex-col gap-3">
              <h3 className="font-display text-4xl font-extrabold uppercase leading-none text-signal">
                {c.title}
              </h3>
              <p className="leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="flex flex-col gap-3 pb-10">
          <p className="eyebrow text-muted-foreground">Included in every quote</p>
          <h2 className="font-display text-5xl font-extrabold uppercase leading-none sm:text-7xl">
            What we bring
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {catalog.map((item) => (
            <CatalogCard key={item.slug} item={item} />
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="flex flex-col gap-3 pb-10">
          <p className="eyebrow text-muted-foreground">How an event works</p>
          <h2 className="text-balance max-w-2xl font-display text-5xl font-extrabold uppercase leading-none sm:text-7xl">
            From site visit to strike
          </h2>
        </div>
        <Steps />
      </section>

      <section className="border-t">
        <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="grid gap-6 pb-10 md:grid-cols-[1fr_minmax(0,28rem)] md:items-end">
            <h2 className="text-balance font-display text-5xl font-extrabold uppercase leading-none sm:text-7xl">
              Tents, halls and open fields
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              If it can hold a crowd, we can put a stage in it. Photos and video
              of our rigs and events are on this site.{" "}
              <Link href="/events" className="text-signal underline underline-offset-4">
                See the events
              </Link>
            </p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-3">
            {events.map((name) => (
              <li key={name} className="flex flex-col gap-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden border bg-muted">
                  <Image
                    src="/placeholder.svg"
                    alt={`Photo placeholder for ${name}`}
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="(min-width: 640px) 33vw, 100vw"
                  />
                </div>
                <span className="eyebrow">{name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactCTA />
    </main>
  );
}
