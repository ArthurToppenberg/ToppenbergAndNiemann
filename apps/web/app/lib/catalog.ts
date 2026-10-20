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
      "Ground-supported truss rigs that turn a tent, hall or field into a stage. We will make it work, no matter the space.",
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

export type EventItem = {
  name: string;
  photos: string[];
  videos?: string[];
};

const photos = (folder: string, files: string[]) =>
  files.map((file) => `/events/${folder}/photos/${file}`);

const videos = (folder: string, files: string[]) =>
  files.map((file) => `/events/${folder}/videos/${file}`);

export const events: EventItem[] = [
  {
    name: "Kampsax Summer Party 2026",
    photos: photos("kampsax-sommerfest-2026", [
      "toppenbergDJ.jpg",
      "kampsax_sensommerfest_001.jpg",
      "kampsax_sensommerfest_002.jpg",
      "kampsax_sensommerfest_003.jpg",
      "kampsax_sensommerfest_004.jpg",
      "kampsax_sensommerfest_005.jpg",
      "kampsax_sensommerfest_006.jpg",
      "kampsax_sensommerfest_007.jpg",
      "kampsax_sensommerfest_008.jpg",
      "kampsax_sensommerfest_009.jpg",
      "kampsax_sensommerfest_010.jpg",
      "kampsax_sensommerfest_011.jpg",
      "kampsax_sensommerfest_012.jpg",
      "kampsax_sensommerfest_013.jpg",
      "kampsax_sensommerfest_014.jpg",
      "kampsax_sensommerfest_015.jpg",
      "kampsax_sensommerfest_016.jpg",
      "kampsax_sensommerfest_017.jpg",
      "kampsax_sensommerfest_018.jpg",
      "kampsax_sensommerfest_019.jpg",
      "kampsax_sensommerfest_020.jpg",
      "kampsax_sensommerfest_021.jpg",
      "kampsax_sensommerfest_022.jpg",
      "kampsax_sensommerfest_023.jpg",
      "kampsax_sensommerfest_024.jpg",
      "kampsax_sensommerfest_025.jpg",
      "kampsax_sensommerfest_026.jpg",
      "kampsax_sensommerfest_027.jpg",
      "kampsax_sensommerfest_028.jpg",
      "kampsax_sensommerfest_029.jpg",
      "kampsax_sensommerfest_030.jpg",
      "kampsax_sensommerfest_031.jpg",
      "kampsax_sensommerfest_032.jpg",
      "kampsax_sensommerfest_033.jpg",
      "kampsax_sensommerfest_034.jpg",
      "kampsax_sensommerfest_035.jpg",
      "kampsax_sensommerfest_036.jpg",
      "kampsax_sensommerfest_037.jpg",
      "kampsax_sensommerfest_038.jpg",
      "kampsax_sensommerfest_039.jpg",
      "kampsax_sensommerfest_040.jpg",
      "kampsax_sensommerfest_041.jpg",
      "kampsax_sensommerfest_042.jpg",
      "kampsax_sensommerfest_043.jpg",
      "kampsax_sensommerfest_044.jpg",
      "kampsax_sensommerfest_045.jpg",
      "kampsax_sensommerfest_046.jpg",
      "kampsax_sensommerfest_047.jpg",
      "kampsax_sensommerfest_048.jpg",
      "kampsax_sensommerfest_049.jpg",
      "kampsax_sensommerfest_050.jpg",
      "kampsax_sensommerfest_051.jpg",
      "kampsax_sensommerfest_052.jpg",
      "kampsax_sensommerfest_053.jpg",
      "kampsax_sensommerfest_054.jpg",
      "kampsax_sensommerfest_055.jpg",
      "kampsax_sensommerfest_056.jpg",
      "kampsax_sensommerfest_057.jpg",
      "kampsax_sensommerfest_058.jpg",
      "kampsax_sensommerfest_059.jpg",
      "kampsax_sensommerfest_060.jpg",
      "kampsax_sensommerfest_061.jpg",
      "kampsax_sensommerfest_062.jpg",
      "kampsax_sensommerfest_063.jpg",
      "kampsax_sensommerfest_064.jpg",
      "kampsax_sensommerfest_065.jpg",
      "kampsax_sensommerfest_066.jpg",
      "kampsax_sensommerfest_067.jpg",
      "kampsax_sensommerfest_068.jpg",
      "kampsax_sensommerfest_069.jpg",
      "kampsax_sensommerfest_070.jpg",
      "kampsax_sensommerfest_071.jpg",
      "kampsax_sensommerfest_072.jpg",
      "kampsax_sensommerfest_073.jpg",
      "kampsax_sensommerfest_074.jpg",
      "kampsax_sensommerfest_075.jpg",
      "kampsax_sensommerfest_076.jpg",
      "kampsax_sensommerfest_077.jpg",
      "kampsax_sensommerfest_078.jpg",
      "kampsax_sensommerfest_079.jpg",
      "kampsax_sensommerfest_080.jpg",
      "kampsax_sensommerfest_081.jpg",
      "kampsax_sensommerfest_082.jpg",
      "kampsax_sensommerfest_083.jpg",
      "kampsax_sensommerfest_084.jpg",
      "kampsax_sensommerfest_085.jpg",
      "kampsax_sensommerfest_086.jpg",
      "kampsax_sensommerfest_087.jpg",
      "kampsax_sensommerfest_088.jpg",
      "kampsax_sensommerfest_089.jpg",
      "kampsax_sensommerfest_090.jpg",
      "kampsax_sensommerfest_091.jpg",
      "kampsax_sensommerfest_092.jpg",
      "kampsax_sensommerfest_093.jpg",
      "kampsax_sensommerfest_094.jpg",
      "kampsax_sensommerfest_095.jpg",
      "kampsax_sensommerfest_096.jpg",
      "kampsax_sensommerfest_097.jpg",
      "kampsax_sensommerfest_098.jpg",
      "kampsax_sensommerfest_099.jpg",
      "kampsax_sensommerfest_100.jpg",
      "kampsax_sensommerfest_101.jpg",
      "kampsax_sensommerfest_102.jpg",
      "kampsax_sensommerfest_103.jpg",
      "kampsax_sensommerfest_104.jpg",
      "kampsax_sensommerfest_105.jpg",
      "kampsax_sensommerfest_106.jpg",
    ]),
  },
  {
    name: "Kampsax BBQ 2026",
    photos: photos("kampsax-bbq-2026", [
      "party-01.jpg",
      "party-05.jpg",
      "party-10.jpg",
      "party-15.jpg",
      "party-20.jpg",
      "party-23.jpg",
    ]),
  },
  {
    name: "Pitbull 2026",
    photos: photos("pitbull-2026", ["dj-crowd-1.jpg"]),
    videos: videos("pitbull-2026", [
      "att.-ZYZ00dUOUKkord3Ugcw6H-u_I2oMdZPtaSxpYsq5bQ.mp4",
      "att.L3j8oGzrSyTCJOsK5RlufK7RVpHOhyUbp2EMS0KVvVc.mp4",
      "att.S_N-slklcPxxuVgG04fH1RGhae2HeDBotHrGDilaOPc.mp4",
      "att.nOBwBzuTdmnYieVIWvWmmnpzUY8YTG4wt9iftY3ZKEE.mp4",
    ]),
  },
  {
    name: "Sensommer 2026",
    photos: photos("sensommer-2026", []),
    videos: videos("sensommer-2026", [
      "dj-crowd.mp4",
      "crowd.mp4",
    ]),
  },
  { name: "DTU Internatinal Party 2026", photos: ["/placeholder.svg", "/placeholder.svg", "/placeholder.svg"] },
  { name: "MARATHON BAR 2026", photos: ["/placeholder.svg", "/placeholder.svg", "/placeholder.svg"] },
];
