export type GalleryItem = {
  slug: string;
  title: string;
  image: string;
  width: number;
  height: number;
};

export const gallery: GalleryItem[] = [
  {
    slug: "wedding-dancefloor",
    title: "Wedding dance floor",
    image: "/placeholders/gallery-wedding-dancefloor.svg",
    width: 800,
    height: 600,
  },
  {
    slug: "club-night",
    title: "Club night",
    image: "/placeholders/gallery-club-night.svg",
    width: 600,
    height: 800,
  },
  {
    slug: "corporate-launch",
    title: "Corporate launch",
    image: "/placeholders/gallery-corporate-launch.svg",
    width: 800,
    height: 600,
  },
  {
    slug: "private-party",
    title: "Private party",
    image: "/placeholders/gallery-private-party.svg",
    width: 800,
    height: 800,
  },
  {
    slug: "booth-setup",
    title: "Booth setup",
    image: "/placeholders/gallery-booth-setup.svg",
    width: 800,
    height: 600,
  },
  {
    slug: "crowd",
    title: "Crowd",
    image: "/placeholders/gallery-crowd.svg",
    width: 600,
    height: 800,
  },
  {
    slug: "after-party",
    title: "After party",
    image: "/placeholders/gallery-after-party.svg",
    width: 800,
    height: 800,
  },
  {
    slug: "festival-set",
    title: "Festival set",
    image: "/placeholders/gallery-festival-set.svg",
    width: 800,
    height: 600,
  },
];
