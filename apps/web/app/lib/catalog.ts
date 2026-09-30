export type CatalogItem = {
  slug: string;
  title: string;
  description: string;
  image: string;
  points: string[];
};

export const catalog: CatalogItem[] = [
  {
    slug: "stage",
    title: "Stage",
    description:
      "Ground-supported truss rigs that turn a tent, hall or field into a stage.",
    image: "/placeholder.svg",
    points: ["Ground-supported truss", "Tent, hall or field", "Planned on a site visit"],
  },
  {
    slug: "lighting",
    title: "Lighting",
    description:
      "LED bars, moving heads and strobes, with programmed light shows.",
    image: "/placeholder.svg",
    points: ["LED bars", "Moving heads", "Strobes", "Programmed light shows"],
  },
  {
    slug: "sound",
    title: "Sound",
    description:
      "Full-range PA and subwoofers, many of them built in-house, with tops sized to the room and monitors for the booth.",
    image: "/placeholder.svg",
    points: ["Full-range PA", "In-house subwoofers", "Tops sized to the room", "Booth monitors"],
  },
  {
    slug: "music",
    title: "Music",
    description:
      "Open-format DJ sets that read the room, from warm-up to the last song, on club-standard decks and a mixer.",
    image: "/placeholder.svg",
    points: ["Open-format sets", "Warm-up to last song", "Club-standard decks", "Mic and MC on request"],
  },
];

export const commitments = [
  {
    title: "One quote",
    body: "Stage, lighting, sound and music are priced together. No separate suppliers to compare.",
  },
  {
    title: "One team",
    body: "The same people do the site visit, the build, the soundcheck, the show and the strike.",
  },
  {
    title: "One contact",
    body: "One person answers for all of it, so nothing falls between suppliers.",
  },
];

export const steps = [
  {
    title: "Site visit and rig plan",
    body: "We look at the venue and plan the stage, lighting and sound for that space.",
  },
  {
    title: "Build and soundcheck",
    body: "We set up the rig and check everything before the doors open.",
  },
  {
    title: "Crew on the night",
    body: "We run the show: lights, sound and music.",
  },
  {
    title: "Strike",
    body: "We take it all down, so you only worry about the guest list.",
  },
];

export const events = ["Kampsax BBQ 2026", "Pitbull 2026", "Sensommer 2026"];
