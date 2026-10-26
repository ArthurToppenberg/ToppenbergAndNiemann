import type { Metadata } from "next";
import { GearCard } from "../components/GearCard";
import { sections } from "../lib/gear";

export const metadata: Metadata = {
  title: "Catalog",
  description:
    "Every component in the Toppenberg & Niemann rig: lighting, truss and sound.",
};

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
                {section.items.map((item) => (
                  <GearCard key={item.name} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
