import type { Metadata } from "next";
import { ContactCTA } from "./components/ContactCTA";
import { BehindTheScenes } from "./components/home/BehindTheScenes";
import { EventGrid } from "./components/home/EventGrid";
import { Faq } from "./components/home/Faq";
import { Intro } from "./components/home/Intro";
import { Packages } from "./components/home/Packages";
import { Testimonials } from "./components/home/Testimonials";
import { dictionary } from "./lib/dictionary";
import { pageMetadata } from "./lib/metadata";
import { paths } from "./lib/routes";

export function generateMetadata(): Metadata {
  const { home } = dictionary;
  return pageMetadata(paths.home, {
    title: home.siteTitle,
    description: home.siteDescription,
    absoluteTitle: true,
  });
}

// The home page is the two things the site is about, the packages we deliver and the events we have done.
// What organisers say and the questions customers ask follow the events, just before the contact block
// (both in app/lib/proof.ts, placeholders until filled in).
export default function Home() {
  return (
    <main className="w-full">
      <Intro />
      <Packages />
      <EventGrid />
      <BehindTheScenes />
      <Testimonials />
      <Faq />
      <ContactCTA />
    </main>
  );
}
