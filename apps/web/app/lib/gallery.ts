export type GalleryCategory = "party" | "rig" | "tent" | "build";

export type GalleryItem = {
  slug: string;
  title: string;
  image: string;
  width: number;
  height: number;
  category: GalleryCategory;
};

const landscape = { width: 1600, height: 1066 };
const portrait = { width: 1200, height: 1600 };

const party = Array.from({ length: 23 }, (_, i): GalleryItem => {
  const n = String(i + 1).padStart(2, "0");
  return {
    slug: `party-${n}`,
    title: "Kampsax Sommerfest — the crowd",
    image: `/images/party/party-${n}.jpg`,
    category: "party",
    ...landscape,
  };
});

const shots = (
  category: GalleryCategory,
  title: string,
  files: string[],
): GalleryItem[] =>
  files.map((file) => ({
    slug: file,
    title,
    image: `/images/${category}/${file}.jpg`,
    category,
    ...portrait,
  }));

export const gallery: GalleryItem[] = [
  ...party.slice(0, 6),
  ...shots("tent", "Tent stage, lit up", ["tent-purple", "tent-4799"]),
  ...party.slice(6, 12),
  ...shots("rig", "Truss rig going up", ["rig-4685", "rig-4687", "rig-4688"]),
  ...party.slice(12, 18),
  ...shots("tent", "Building the tent stage", ["tent-4796", "tent-4808", "tent-4805"]),
  ...party.slice(18),
  ...shots("build", "Building our own subwoofers", [
    "build-4109",
    "build-4105",
    "build-4650",
    "build-4673",
  ]),
];

export const categoryLabels: Record<GalleryCategory, string> = {
  party: "The party",
  tent: "Stage & tent",
  rig: "Truss rig",
  build: "Sub build",
};
