import type { Metadata } from "next";
import { CatalogCard } from "../components/CatalogCard";
import { ContactCTA } from "../components/ContactCTA";
import { catalog } from "../lib/catalog";

export const metadata: Metadata = {
  title: "What we bring",
  description: "Truss lighting, sound and DJs from Toppenberg & Niemann.",
};

export default function CatalogPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16 sm:py-20">
      <div className="flex flex-col gap-1 pb-10">
        <h1 className="text-3xl font-semibold tracking-tight">What we bring</h1>
        <p className="text-sm text-muted-foreground">
          Every setup is scaled to your venue, crowd and timeline —
          get in touch and we will plan the rig with you.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {catalog.map((item, index) => (
          <CatalogCard key={item.slug} item={item} eager={index < 2} />
        ))}
      </div>
      <div className="-mx-6 mt-16"><ContactCTA /></div>
    </main>
  );
}
