import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactCTA } from "../components/ContactCTA";
import { EventGrid } from "../components/home/EventGrid";
import { Faq } from "../components/home/Faq";
import { Intro } from "../components/home/Intro";
import { Packages } from "../components/home/Packages";
import { Testimonials } from "../components/home/Testimonials";
import { getDictionary } from "../lib/dictionary";
import { isLang } from "../lib/i18n";
import { pageMetadata } from "../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { home } = getDictionary(lang);
  return pageMetadata(lang, "home", {
    title: "Toppenberg & Niemann",
    description: home.siteDescription,
    absoluteTitle: true,
  });
}

// The home page is the two things the site is about, the packages we deliver and the events we have done.
// What organisers say and the questions customers ask follow the events, just before the contact block
// (both in app/lib/proof.ts, placeholders until filled in).
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <main className="w-full">
      <Intro lang={lang} />
      <Packages lang={lang} />
      <EventGrid lang={lang} />
      <Testimonials lang={lang} />
      <Faq lang={lang} />
      <ContactCTA lang={lang} />
    </main>
  );
}
