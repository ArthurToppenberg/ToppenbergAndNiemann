import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogCard } from "../components/CatalogCard";
import { ContactCTA } from "../components/ContactCTA";
import { HeroVideo } from "../components/HeroVideo";
import { MotionDiv, MotionSection } from "../components/motion";
import { catalog } from "../lib/catalog";
import { getDictionary } from "../lib/dictionary";
import { href, isLang } from "../lib/i18n";
import { pageMetadata } from "../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { home } = getDictionary(lang);
  return pageMetadata(lang, "home", {
    title: home.siteTitle,
    description: home.siteDescription,
    absoluteTitle: true,
  });
}

const fadeInUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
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
            <h1 className="font-display text-3xl font-extrabold uppercase leading-none sm:text-5xl">
              {t.home.tagline}
            </h1>
          </MotionDiv>
          <MotionDiv className="flex flex-wrap items-center gap-3" variants={fadeInUp}>
            <Link
              href={href(lang, "contact")}
              className="eyebrow inline-flex h-12 items-center gap-2 bg-signal px-6 text-ink transition-opacity hover:opacity-90"
            >
              {t.nav.getQuote}
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href={href(lang, "what-we-bring")}
              className="eyebrow inline-flex h-12 items-center border border-white/40 px-6 transition-colors hover:bg-white/10"
            >
              {t.nav.whatWeBring}
            </Link>
            <Link
              href={href(lang, "events")}
              className="eyebrow inline-flex h-12 items-center border border-white/40 px-6 transition-colors hover:bg-white/10"
            >
              {t.home.seeEvents}
            </Link>
          </MotionDiv>
        </MotionSection>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col gap-3 pb-10">
          <h2 className="font-display text-5xl font-extrabold uppercase leading-none sm:text-7xl">
            {t.home.sectionHeading}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {catalog.map((item) => (
            <CatalogCard key={item.slug} item={item} lang={lang} />
          ))}
        </div>
      </section>

      <ContactCTA lang={lang} />
    </main>
  );
}
