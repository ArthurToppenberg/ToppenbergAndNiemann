import type { Metadata } from "next";
import Image from "next/image";
import { ContactCTA } from "../components/ContactCTA";

export const metadata: Metadata = {
  title: "Catalog",
  description:
    "Every component in the Toppenberg & Niemann rig: lighting, truss and sound.",
};

const item = (folder: string, file: string, name: string) => ({
  name,
  src: `/catalog/${folder}/${file}`,
});

const sections = [
  {
    title: "Lights",
    items: [
      item("lights", "prolights-fury-400s-moving-head.jpg", "Prolights Fury 400S moving head"),
      item("lights", "led-flat-par-rgb.jpg", "LED flat par RGB"),
      item("lights", "euro-light-long.jpg", "Euro light, long"),
      item("lights", "euro-light-short.jpg", "Euro light, short"),
      item("lights", "stariville.jpg", "Stairville"),
    ],
  },
  {
    title: "Truss",
    items: [
      item("truss", "truss-straight-section.jpg", "Straight section"),
      item("truss", "truss-corner-2way-90deg.jpg", "2-way 90° corner"),
      item("truss", "truss-junction-3way-t.jpg", "3-way T junction"),
      item("truss", "truss-junction-4way-nixpro.jpg", "4-way junction (Nixpro)"),
    ],
  },
  {
    title: "Sound",
    items: [
      item("sound", "jbl-active-speaker.jpg", "JBL active speaker"),
      item("sound", "subwoofer-cabinet.jpg", "Subwoofer cabinet"),
    ],
  },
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
                {section.items.map(({ name, src }) => (
                  <figure key={src} className="flex flex-col gap-3">
                    <div className="relative aspect-[16/10] w-full overflow-hidden border bg-muted">
                      <Image
                        src={src}
                        alt={name}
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
