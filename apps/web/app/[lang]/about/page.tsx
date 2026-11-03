import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContactCTA } from "../../components/ContactCTA";
import { contact } from "../../lib/contact";
import { getDictionary } from "../../lib/dictionary";
import { isLang } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { aboutPage } = getDictionary(lang);
  return pageMetadata(lang, "about", { title: aboutPage.title, description: aboutPage.description });
}

const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

// Each person's picture shows their half of the night: the decks, the lights.
const photos = [
  "/events/kampsax-sommerfest-2026/photos/toppenbergDJ.jpg",
  "/gear/lights/kampsax-sommerfest.jpeg",
];
const strip = [
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_064.jpg",
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_010.jpg",
];

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { aboutPage } = t;
  return (
    <main className="w-full">
      <section className="frame grid gap-10 pb-24 pt-16 sm:pb-32 sm:pt-24 lg:grid-cols-12 lg:gap-x-8">
        <div className="flex flex-col gap-8 lg:col-span-5">
          <h1 data-reveal className="step-giant">
            {aboutPage.heading}
          </h1>
          <p data-reveal style={d(120)} className="step-lead max-w-[28ch]">
            {aboutPage.lead}
          </p>
        </div>
        <div data-reveal style={d(160)} className="relative aspect-[16/10] w-full overflow-hidden bg-surface-2 lg:col-span-7">
          <Image
            src="/hero/hero-poster.jpg"
            alt={aboutPage.heroAlt}
            fill
            priority
            className="object-cover"
            sizes="(min-width: 1024px) 58vw, 100vw"
          />
        </div>
      </section>

      {aboutPage.people.map((person, i) => {
        const flip = i % 2 === 1;
        return (
          <section
            key={person.name}
            className={`frame grid items-center gap-10 py-20 sm:py-28 lg:grid-cols-12 lg:gap-x-8 ${
              flip ? "bg-surface-2" : "bg-surface"
            }`}
          >
            <div
              data-reveal
              className={`relative aspect-[3/2] w-full overflow-hidden lg:col-span-7 ${
                flip ? "lg:col-start-1" : "lg:order-2 lg:col-start-6"
              }`}
            >
              <Image
                src={photos[i]}
                alt={person.photoAlt}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 58vw, 100vw"
              />
            </div>
            <div
              className={`flex flex-col gap-6 lg:col-span-4 ${
                flip ? "lg:col-start-9" : "lg:order-1 lg:col-start-1"
              }`}
            >
              <h2 data-reveal style={d(80)} className="step-title text-balance">
                {person.name}
              </h2>
              <p data-reveal style={d(160)} className="step-lead font-display font-bold text-signal">
                {person.role}
              </p>
              <p data-reveal style={d(220)} className="max-w-[32ch]">
                {person.text}
              </p>
              {"link" in person && person.link && (
                <a
                  data-reveal
                  style={d(280)}
                  href={contact.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit font-display font-bold underline underline-offset-4 hover:text-signal"
                >
                  {person.link}
                </a>
              )}
            </div>
          </section>
        );
      })}

      <section className="frame py-24 sm:py-32">
        <p data-reveal className="step-head max-w-[18ch] pb-12 text-balance">
          {aboutPage.together}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {strip.map((src, i) => (
            <div key={src} data-reveal style={d(i * 100)} className="relative aspect-[3/2] overflow-hidden">
              <Image
                src={src}
                alt={aboutPage.stripAlt(i + 1)}
                fill
                className="object-cover"
                sizes="(min-width: 640px) 50vw, 100vw"
              />
            </div>
          ))}
        </div>
      </section>

      <ContactCTA lang={lang} />
    </main>
  );
}
