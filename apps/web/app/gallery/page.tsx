import type { Metadata } from "next";
import { GalleryGrid } from "../components/GalleryGrid";
import { gallery } from "../lib/gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos from weddings, club nights, and events played by Toppenberg & Niemann.",
};

export default function GalleryPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <div className="flex flex-col gap-1 pb-10">
        <h1 className="text-3xl font-semibold tracking-tight">Gallery</h1>
        <p className="text-sm text-muted-foreground">
          A look at recent nights — click a photo to enlarge it.
        </p>
      </div>
      <GalleryGrid items={gallery} />
    </main>
  );
}
