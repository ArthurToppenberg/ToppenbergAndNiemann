import type { Metadata } from "next";
import Image from "next/image";
import { GalleryGrid } from "../components/GalleryGrid";
import { gallery } from "../lib/gallery";

const clips = ["dj-crowd", "blue-floor", "truss-green", "truss-blue", "subwoofers"];

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos and video from events by Toppenberg & Niemann.",
};

export default function GalleryPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16 sm:py-20">
      <div className="flex flex-col gap-1 pb-10">
        <h1 className="text-3xl font-semibold tracking-tight">Gallery</h1>
        <p className="text-sm text-muted-foreground">
          A look at recent nights — click a photo to enlarge it.
        </p>
      </div>
      <ul className="mb-10 flex snap-x gap-4 overflow-x-auto pb-2">
        {clips.map((name) => (
          <li
            key={name}
            className="relative aspect-[9/16] w-44 shrink-0 snap-start overflow-hidden rounded-xl border bg-muted sm:w-52"
          >
            <Image
              src="/placeholder.svg"
              alt=""
              fill
              unoptimized
              loading="lazy"
              className="object-cover"
              sizes="13rem"
            />
          </li>
        ))}
      </ul>
      <GalleryGrid items={gallery} />
    </main>
  );
}
