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
    link: { href: "https://www.instagram.com/toppenbergdj/", label: "Instagram" },
  },
  {
    slug: "lighting",
    title: "Lighting",
    description:
      "Light technician who DJs the lights live, all night.",
    image: "/gear/lights/shus-moving-heads.jpg",
    points: ["Moving heads", "Light bars", "Strobes", "Smoke machine"],
  },
  {
    slug: "stage",
    title: "Truss",
    description:
      "Ground-supported truss rigs that turn a tent, hall or field into a stage.",
    image: "/gear/truss-setup/large-virtural-stage.jpg",
  },
  {
    slug: "sound",
    title: "Speakers",
    description:
      "Full-range PA and subwoofers, many of them built in-house, with tops sized to the room and monitors for the booth.",
    image: "/gear/speaker-build/cubo18_subwoofer.jpg",
  },
];

export const events = ["Kampsax Summer Party 2026", "Pitbull 2026", "Sensommer 2026", "DTU Internatinal Party 2026"];
