import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CatalogCard } from "./components/CatalogCard";
import { ContactCTA } from "./components/ContactCTA";
import { HeroVideo } from "./components/HeroVideo";
import { MotionDiv, MotionH1, MotionP, MotionSection } from "./components/motion";
import { catalog } from "./lib/catalog";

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
          src="/hero/hero-av1.mp4"
          type='video/mp4; codecs="av01.0.08M.10"'
          poster="/hero/hero-poster.jpg"
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-black/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/55 to-transparent" />

        <MotionSection
          className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pb-32 pt-32 sm:px-8 sm:pb-44"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          <MotionDiv variants={fadeInUp}>
            <p className="font-display text-3xl font-extrabold uppercase leading-none sm:text-5xl">
              Want to level up your next party?
            </p>
          </MotionDiv>
          <MotionDiv className="flex flex-wrap items-center gap-3" variants={fadeInUp}>
            <Link
              href="/contact"
              className="eyebrow inline-flex h-12 items-center gap-2 bg-signal px-6 text-ink transition-opacity hover:opacity-90"
            >
              Get a quote
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/what-we-bring"
              className="eyebrow inline-flex h-12 items-center border border-white/40 px-6 transition-colors hover:bg-white/10"
            >
              What we bring
            </Link>
            <Link
              href="/events"
              className="eyebrow inline-flex h-12 items-center border border-white/40 px-6 transition-colors hover:bg-white/10"
            >
              See previous events
            </Link>
          </MotionDiv>
        </MotionSection>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col gap-3 pb-10">
          <h2 className="font-display text-5xl font-extrabold uppercase leading-none sm:text-7xl">
            Stage - lights - speakers
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {catalog.map((item) => (
            <CatalogCard key={item.slug} item={item} />
          ))}
        </div>
      </section>

      <ContactCTA />
    </main>
  );
}
