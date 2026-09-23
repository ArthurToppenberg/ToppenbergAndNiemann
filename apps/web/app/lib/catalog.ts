export type CatalogItem = {
  slug: string;
  title: string;
  description: string;
  image: string;
  priceFrom: string;
};

export const catalog: CatalogItem[] = [
  {
    slug: "weddings",
    title: "Weddings",
    description:
      "Ceremony, dinner, and dance floor sets tailored to your guest list and timeline.",
    image: "/placeholders/catalog-weddings.svg",
    priceFrom: "From 8,000 DKK",
  },
  {
    slug: "club-nights",
    title: "Club Nights",
    description:
      "High-energy open-format sets for clubs and late-night venues.",
    image: "/placeholders/catalog-club.svg",
    priceFrom: "From 4,500 DKK",
  },
  {
    slug: "corporate-events",
    title: "Corporate Events",
    description:
      "Background-to-dancefloor sets for conferences, launches, and company parties.",
    image: "/placeholders/catalog-corporate.svg",
    priceFrom: "From 6,000 DKK",
  },
  {
    slug: "private-parties",
    title: "Private Parties",
    description:
      "Birthdays, anniversaries, and house parties, scaled to any size venue.",
    image: "/placeholders/catalog-private.svg",
    priceFrom: "From 3,500 DKK",
  },
];
