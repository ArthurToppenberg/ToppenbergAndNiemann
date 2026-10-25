import type { Metadata } from "next";
import Image from "next/image";
import { ContactCTA } from "../components/ContactCTA";

export const metadata: Metadata = {
  title: "Catalog",
  description:
    "Every component in the Toppenberg & Niemann rig: lighting, truss and sound.",
};

const sections = [
  { title: "Configurations", items: ["Configuration 1", "Configuration 2", "Configuration 3"] },
  { title: "Lights", items: ["Stage 1", "Stage 2", "Stage 3", "Stage 4", "Stage 5", "Stage 6"] },
  { title: "Sound", items: ["Audio 1", "Audio 2", "Audio 3", "Audio 4", "Audio 5", "Audio 6"] },
];

export default function CatalogPage() {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="flex flex-col gap-5 pb-8">
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
            Catalog
          </h1>
        </div>

        <div className="flex flex-col gap-16">
          {sections.map((section) => (
            <section key={section.title} className="flex flex-col gap-6 border-t pt-8">
              <h2 className="font-display text-4xl font-extrabold uppercase leading-none text-signal sm:text-5xl">
                {section.title}
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((name) => (
                  <figure key={name} className="flex flex-col gap-3">
                    <div className="relative aspect-[16/10] w-full overflow-hidden border bg-muted">
                      <Image
                        src="/placeholder.svg"
                        alt={`Placeholder for ${name.toLowerCase()}`}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      />
                    </div>
                    <figcaption className="text-lg">{name}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
