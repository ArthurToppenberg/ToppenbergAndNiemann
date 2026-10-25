import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Catalog",
  description:
    "Every component in the Toppenberg & Niemann rig: lighting, truss and sound.",
};

export default function GearPage() {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
          Catalog
        </h1>
      </div>
    </main>
  );
}
