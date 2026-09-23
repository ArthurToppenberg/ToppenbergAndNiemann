export type CatalogItem = {
  slug: string;
  title: string;
  description: string;
  image: string;
  video?: string;
  points: string[];
};

export const catalog: CatalogItem[] = [
  {
    slug: "truss-lighting",
    title: "Truss & lighting",
    description:
      "Truss rigs, LED bars, moving heads and strobes that turn a tent, hall or field into a stage.",
    image: "/images/rig/rig-4685.jpg",
    video: "truss-red",
    points: ["Ground-supported truss", "LED bars & moving heads", "Programmed light shows"],
  },
  {
    slug: "sound",
    title: "Speakers & subwoofers",
    description:
      "Full-range PA and subwoofers — many of them built in-house — with the punch to fill a big tent.",
    image: "/images/build/build-4673.jpg",
    video: "subwoofers",
    points: ["Custom-built subs", "Tops sized to the room", "Monitors for the booth"],
  },
  {
    slug: "dj",
    title: "DJ & music",
    description:
      "Open-format sets that read the room, from warm-up to the last song, on proper club gear.",
    image: "/images/promo/dj-crew.jpg",
    video: "dj-crowd",
    points: ["Open-format sets", "Club-standard decks & mixer", "Mic and MC on request"],
  },
  {
    slug: "full-production",
    title: "Full event production",
    description:
      "We build, run and strike it all — rig, sound, lights and music — so you only worry about the guest list.",
    image: "/images/tent/tent-purple.jpg",
    video: "blue-floor",
    points: ["Site visit & rig plan", "Build & soundcheck", "Crew on the night"],
  },
];
