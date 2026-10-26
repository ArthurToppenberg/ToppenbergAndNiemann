export type CatalogItem = {
  slug: string;
  title: string;
  description: string;
  image: string;
  points?: string[];
  link?: { href: string; label: string };
};

export const catalog: CatalogItem[] = [
  {
    slug: "music",
    title: "DJ",
    description:
      "International DJ who adapts the set to any setting.",
    image: "/events/kampsax-sommerfest-2026/photos/toppenbergDJ.jpg",
    link: { href: "https://www.instagram.com/djtutudk/", label: "Instagram" },
  },
  {
    slug: "lighting",
    title: "Lighting",
    description:
      "Light technician who DJs the lights live, all night.",
    image: "/gear/lights/kampsax-sommerfest.jpeg",
    points: ["Moving heads", "Light bars", "Strobes", "Smoke machine"],
  },
  {
    slug: "stage",
    title: "Truss",
    description:
      "Ground-supported truss rigs that turn a tent, hall or field into a stage. We will make it work, no matter the space.",
    image: "/gear/truss/large-virtural-stage.jpg",
  },
  {
    slug: "sound",
    title: "Speakers",
    description:
      "Full-range PA and subwoofers, many of them built in-house, with tops sized to the room and monitors for the booth.",
    image: "/gear/speaker/cubo18_subwoofer.jpg",
  },
];
