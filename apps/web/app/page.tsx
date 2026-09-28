import { buttonVariants } from "@app/ui/components/button";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ContactCTA } from "./components/ContactCTA";
import { CatalogCard } from "./components/CatalogCard";
import { MotionDiv, MotionH1, MotionP, MotionSection } from "./components/motion";
import { catalog } from "./lib/catalog";

const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const reels = ["truss-red", "truss-green", "truss-blue", "crowd", "speaker-tent"];
const strip = ["party-03", "party-06", "party-10", "party-14", "party-17", "party-21"];
const placeholder = "/placeholder.svg";

const accent = "text-[#f5c242]";

export default function Home() {
  return (
    <main className="w-full">
      <section className="relative isolate flex min-h-[80vh] items-end overflow-hidden">
        <Image
          src={placeholder}
          alt=""
          fill
          priority
          unoptimized
          className="-z-20 object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-black/20" />
        <MotionSection
          className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pb-16 pt-32 text-white sm:pb-24"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          <MotionP
            className={`text-xs font-bold uppercase tracking-[0.3em] ${accent}`}
            variants={fadeInUp}
          >
            Event · DJ · Party
          </MotionP>
          <MotionH1
            className="max-w-4xl text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-7xl"
            variants={fadeInUp}
          >
            <span className="sr-only">Toppenberg &amp; Niemann — </span>
            Truss lights. <span className={accent}>Big sound.</span> Your party.
          </MotionH1>
          <MotionP
            className="max-w-xl text-lg leading-relaxed text-white/80"
            variants={fadeInUp}
          >
            We bring the rig, the speakers and the music — and build it into a
            night people talk about.
          </MotionP>
          <MotionDiv className="flex flex-wrap items-center gap-3 pt-2" variants={fadeInUp}>
            <Link href="/catalog" className={buttonVariants({ variant: "default" })}>
              What we bring
              <ArrowRight className="size-4" />
            </Link>
            <a
              href="#contact"
              className="inline-flex h-9 items-center rounded-md border border-white/30 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              Book us
            </a>
          </MotionDiv>
        </MotionSection>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-16 sm:py-24">
        <div className="flex flex-col gap-1 pb-8">
          <h2 className="text-3xl font-black uppercase tracking-tight">Rigged for the night</h2>
          <p className="text-sm text-muted-foreground">
            Lights, sound and music — one crew, one plan.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.map((item) => (
            <CatalogCard key={item.slug} item={item} />
          ))}
        </div>
      </section>

      <section className="border-y bg-black py-16 text-white sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-6">
          <div className="flex flex-col gap-1 pb-8">
            <h2 className="text-3xl font-black uppercase tracking-tight">
              <span className={accent}>Live</span> from the rig
            </h2>
            <p className="text-sm text-white/60">Clips from our own builds and nights.</p>
          </div>
          <ul className="flex snap-x gap-4 overflow-x-auto pb-4 [scrollbar-width:thin]">
            {reels.map((name) => (
              <li
                key={name}
                className="relative aspect-[9/16] w-52 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/10 sm:w-60"
              >
                <Image
                  src={placeholder}
                  alt=""
                  fill
                  unoptimized
                  loading="lazy"
                  className="object-cover"
                  sizes="15rem"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-16 sm:py-24 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <p className={`text-xs font-bold uppercase tracking-[0.3em] ${accent}`}>Case</p>
          <h2 className="text-4xl font-black uppercase leading-none tracking-tight">
            Kampsax Sommerfest
          </h2>
          <p className="text-muted-foreground">
            A tent, a bare floor and a few days: we built the truss, hung the
            lights, flew the speakers and ran the decks for the whole party.
            Two nights of build turned into a packed dance floor.
          </p>
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
          >
            See more from the build and the night
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="relative mx-auto aspect-[990/1400] w-full max-w-sm overflow-hidden rounded-2xl border">
          <Image
            src={placeholder}
            alt=""
            fill
            unoptimized
            className="object-cover"
            sizes="(min-width: 768px) 24rem, 90vw"
          />
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-16 sm:pb-24">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {strip.map((id) => (
            <li key={id} className="relative aspect-square overflow-hidden rounded-lg">
              <Image
                src={placeholder}
                alt=""
                fill
                unoptimized
                loading="lazy"
                className="object-cover"
                sizes="(min-width: 1024px) 16vw, 33vw"
              />
            </li>
          ))}
        </ul>
        <div className="pt-6">
          <Link
            href="/gallery"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Full gallery
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
      <ContactCTA />
    </main>
  );
}
