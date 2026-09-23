import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About",
  description: "The event crew behind Toppenberg & Niemann.",
};

const founders = [
  {
    name: "Toppenberg",
    image: "/placeholders/founder-toppenberg.svg",
    bio: "Bio placeholder — background, specialties, and go-to genres go here.",
  },
  {
    name: "Niemann",
    image: "/placeholders/founder-niemann.svg",
    bio: "Bio placeholder — background, specialties, and go-to genres go here.",
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16 sm:py-20">
      <div className="flex flex-col gap-1 pb-10">
        <h1 className="text-3xl font-semibold tracking-tight">About us</h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Placeholder company story — how Toppenberg &amp; Niemann started,
          what kind of events we play, and what sets our sets apart.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {founders.map((founder) => (
          <div key={founder.name} className="flex flex-col gap-4">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl border bg-muted">
              <Image
                src={founder.image}
                alt=""
                fill
                unoptimized
                className="object-cover"
                sizes="(min-width: 640px) 50vw, 100vw"
              />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold tracking-tight">
                {founder.name}
              </h2>
              <p className="text-sm text-muted-foreground">{founder.bio}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
