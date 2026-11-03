import type { L } from "./i18n.ts";

export type CatalogItem = {
  slug: string;
  title: L;
  description: L;
  image: string;
  points?: L[];
  link?: { href: string; label: L };
};

export const catalog: CatalogItem[] = [
  {
    slug: "music",
    title: { da: "DJ", en: "DJ" },
    description: {
      da: "International DJ, der tilpasser sættet til enhver stemning.",
      en: "International DJ who adapts the set to any setting.",
    },
    image: "/events/kampsax-sommerfest-2026/photos/toppenbergDJ.jpg",
    link: { href: "https://www.instagram.com/toppenberg.niemann/", label: { da: "Instagram", en: "Instagram" } },
  },
  {
    slug: "lighting",
    title: { da: "Lys", en: "Lighting" },
    description: {
      da: "Lysmand, der DJ'er lyset live, hele natten.",
      en: "Light technician who DJs the lights live, all night.",
    },
    image: "/gear/lights/kampsax-sommerfest.jpeg",
    points: [
      { da: "Moving heads", en: "Moving heads" },
      { da: "Lysbjælker", en: "Light bars" },
      { da: "Strobes", en: "Strobes" },
      { da: "Røgmaskine", en: "Smoke machine" },
    ],
  },
  {
    slug: "stage",
    title: { da: "Truss", en: "Truss" },
    description: {
      da: "Truss-konstruktioner på jorden, der gør et telt, en hal eller en mark til en scene. Vi får det til at virke, uanset pladsen.",
      en: "Ground-supported truss rigs that turn a tent, hall or field into a stage. We will make it work, no matter the space.",
    },
    image: "/gear/truss/large-virtural-stage.jpg",
  },
  {
    slug: "sound",
    title: { da: "Højttalere", en: "Speakers" },
    description: {
      da: "Fuldt PA-anlæg og subwoofere, mange af dem bygget selv, med tops tilpasset rummet og monitorer til DJ-bordet.",
      en: "Full-range PA and subwoofers, many of them built in-house, with tops sized to the room and monitors for the booth.",
    },
    image: "/gear/speaker/cubo18_subwoofer.jpg",
  },
];
