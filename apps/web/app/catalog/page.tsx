import type { Metadata } from "next";
import { CatalogCard } from "../components/CatalogCard";
import { catalog } from "../lib/catalog";

export const metadata: Metadata = {
  title: "Catalog",
  description: "Event types and packages booked with Toppenberg & Niemann.",
};

export default function CatalogPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <div className="flex flex-col gap-1 pb-10">
        <h1 className="text-3xl font-semibold tracking-tight">Catalog</h1>
        <p className="text-sm text-muted-foreground">
          Every package can be adjusted for venue size, timeline, and genre —
          get in touch for a quote.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {catalog.map((item, index) => (
          <CatalogCard key={item.slug} item={item} eager={index < 2} />
        ))}
      </div>
    </main>
  );
}
