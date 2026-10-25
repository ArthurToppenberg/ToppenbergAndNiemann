import type { Metadata } from "next";
import Image from "next/image";
import { ContactCTA } from "../components/ContactCTA";
import { catalog } from "../lib/catalog";

export const metadata: Metadata = {
  title: "What we bring",
  description:
    "Stage, lighting, sound and music from Toppenberg & Niemann, in one quote.",
};

export default function WhatWeBringPage() {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="flex flex-col gap-5 pb-14">
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
            What we bring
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
                  alt={`Photo placeholder for ${item.title.toLowerCase()}`}
                  fill
                  loading={index < 2 ? "eager" : "lazy"}
                  unoptimized
                  className="object-cover"
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
              </div>
              <div className="flex flex-col gap-5">
                <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-signal sm:text-6xl">
                  {item.title}
                </h2>
                <p className="max-w-md text-lg leading-relaxed">{item.description}</p>
        {item.points && (
          <ul className="text-lg list-disc pl-5 marker:text-signal">
            {item.points.map((p) => (
              <li key={p}>{p}</li>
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
            {item.link.label}
          </a>
        )}
              </div>
            </article>
          ))}
        </div>
      </div>
      <ContactCTA />
    </main>
  );
}
