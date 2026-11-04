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
      da: "Vi bygger scenen, så et telt, en hal eller en mark er klar til fest. Det virker, uanset pladsen.",
      en: "We build the stage, so a tent, hall or field is ready for a party. It works, whatever the space.",
    },
    image: "/gear/truss/large-virtural-stage.jpg",
  },
  {
    slug: "sound",
    title: { da: "Højttalere", en: "Speakers" },
    description: {
      da: "Vi medbringer de højttalere, der skal til for at fylde stedet, med dyb bas. Mange af dem har vi bygget selv.",
      en: "We bring the speakers needed to fill your venue, with deep bass. Many of them we built ourselves.",
    },
    image: "/gear/speaker/cubo18_subwoofer.jpg",
  },
];
