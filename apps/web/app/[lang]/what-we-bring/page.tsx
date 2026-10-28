import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContactCTA } from "../../components/ContactCTA";
import { catalog } from "../../lib/catalog";
import { getDictionary } from "../../lib/dictionary";
import { isLang } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/what-we-bring">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { whatWeBring } = getDictionary(lang);
  return pageMetadata(lang, "what-we-bring", { title: whatWeBring.title, description: whatWeBring.description });
}

export default async function WhatWeBringPage({ params }: PageProps<"/[lang]/what-we-bring">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="flex flex-col gap-5 pb-14">
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
            {t.whatWeBring.heading}
          </h1>
        </div>

        <div className="flex flex-col border-t">
          {catalog.map((item, index) => (
            <article
              key={item.slug}
              className="grid gap-8 border-b py-10 md:grid-cols-2 md:items-center md:gap-14"
            >
              <div
                className={`relative aspect-[16/10] w-full overflow-hidden border bg-muted ${
                  index % 2 === 1 ? "md:order-2" : ""
                }`}
              >
                <Image
                  src={item.image}
                  alt={t.catalogCard.photoAlt(item.title[lang])}
                  fill
                  loading={index < 2 ? "eager" : "lazy"}
                  className="object-cover"
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
              </div>
              <div className="flex flex-col gap-5">
                <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-signal sm:text-6xl">
                  {item.title[lang]}
                </h2>
                <p className="max-w-md text-lg leading-relaxed">{item.description[lang]}</p>
        {item.points && (
          <ul className="text-lg list-disc pl-5 marker:text-signal">
            {item.points.map((p) => (
              <li key={p.en}>{p[lang]}</li>
            ))}
          </ul>
        )}
        {item.link && (
          <a
            href={item.link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit text-lg text-signal underline underline-offset-4"
          >
            {item.link.label[lang]}
          </a>
        )}
              </div>
            </article>
          ))}
        </div>
      </div>
      <ContactCTA lang={lang} />
    </main>
  );
}
