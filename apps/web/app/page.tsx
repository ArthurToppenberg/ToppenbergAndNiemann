import { buttonVariants } from "@app/ui/components/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ContactCTA } from "./components/ContactCTA";
import { CatalogCard } from "./components/CatalogCard";
import { HeroVideo } from "./components/HeroVideo";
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

export default function Home() {
  return (
    <main className="w-full">
      <section className="relative isolate flex min-h-[80vh] items-end overflow-hidden">
        <HeroVideo
          src="/pitbull%202026/att.S_N-slklcPxxuVgG04fH1RGhae2HeDBotHrGDilaOPc.mp4"
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-black/20" />
        <MotionSection
          className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pb-16 pt-32 text-white sm:pb-24"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          <MotionH1
            className="max-w-4xl text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-7xl"
            variants={fadeInUp}
          >
            <span className="sr-only">Toppenberg &amp; Niemann — </span>
            We bring the festival experience to you
          </MotionH1>
          <MotionP
            className="max-w-xl text-lg leading-relaxed text-white/80"
            variants={fadeInUp}
          >
            Upgrade your next event / party to the next level. We handle the Speakers, Lights, and DJ.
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

      <ContactCTA />
    </main>
  );
}
