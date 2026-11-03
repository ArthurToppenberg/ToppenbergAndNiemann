export type EventItem = {
  name: string;
  /** Danish display name, when it differs from `name`. */
  nameDa?: string;
  photos: string[];
  videos?: string[];
  /** Full-length after movie, played in a modal from a button by the title. */
  aftermovie?: string;
};

const PLACEHOLDER = "/placeholder.svg";

const photos = (folder: string, files: string[]) =>
  files.map((file) => `/events/${folder}/photos/${file}`);

const videos = (folder: string, files: string[]) =>
  files.map((file) => `/events/${folder}/videos/${file}`);

// Numbered files, e.g. numbered("x_", [1, 5], "jpg", 3) -> x_001.jpg, x_005.jpg.
const numbered = (prefix: string, nums: number[], ext: string, pad: number) =>
  nums.map((n) => `${prefix}${String(n).padStart(pad, "0")}.${ext}`);

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Which photos are listed is deliberate: scripts/media.mjs prunes everything
// in public/ that isn't referenced from here or from app/.
export const events: EventItem[] = [
  {
    name: "Kampsax Summer Party 2026",
    nameDa: "Kampsax Sommerfest 2026",
    aftermovie: "/events/kampsax-sommerfest-2026/videos/aftermovie.mp4",
    photos: photos("kampsax-sommerfest-2026", [
      "toppenbergDJ.jpg",
      ...numbered("kampsax_sensommerfest_", range(1, 106), "jpg", 3),
    ]),
  },
  {
    name: "Pitbull 2026",
    photos: [],
    videos: videos("pitbull-2026", [
      "att.S_N-slklcPxxuVgG04fH1RGhae2HeDBotHrGDilaOPc.mp4",
      "att.nOBwBzuTdmnYieVIWvWmmnpzUY8YTG4wt9iftY3ZKEE.mp4",
      "att.-ZYZ00dUOUKkord3Ugcw6H-u_I2oMdZPtaSxpYsq5bQ.mp4"
    ]),
  },
  {
    name: "Sensommer 2026",
    photos: [],
    videos: videos("sensommer-2026", ["crowd.mp4"]),
  },
  {
    name: "Kampsax BBQ 2026",
    photos: photos("kampsax-bbq-2026", numbered("party-", [1, 5, 10, 15, 20, 23], "jpg", 2)),
  },
  {
    name: "DTU International Night 2026",
    photos: photos(
      "international-night-2026",
      numbered(
        "DSC_",
        [
          144, 149, 151, 152, 155, 159, 160, 162, 164, 169, 172, 173, 174, 176, 181,
          184, 194, 195, 197, 198, 202, 204, 208, 211, 216, 217, 218, 219, 225, 227,
          231, 234, 236, 238, 239, 240, 241, 246, 249, 251, 254, 260, 261, 262, 265,
          271, 275, 279, 282, 283, 285, 289, 292, 294, 300, 304, 305, 315, 316, 322,
          323, 324, 327, 332, 340, 343, 347, 349, 352, 355, 358, 359, 363, 375, 379,
          386, 391, 393, 394, 395, 398, 400, 401, 407, 422, 423, 429, 430, 432, 433,
          437, 441, 442, 443, 446, 449, 452, 453, 459, 463, 467, 468, 469, 473, 474,
          484, 485, 499, 500, 501, 508, 512, 519, 520, 526, 537, 541, 542, 544, 545,
          546, 548, 550, 567, 577, 578, 581, 582, 585, 587, 590, 592, 593, 598, 604,
          605, 606, 607, 611, 612, 615, 616, 620, 628, 636, 637, 642, 643, 644, 645,
          646, 647, 648, 654, 656, 657, 660, 664, 672, 681, 682, 683, 685, 697, 698,
          699, 700, 703, 711, 715, 718, 719, 720, 723,
        ],
        "jpg",
        4,
      ),
    ),
  },
  { name: "MARATHON BAR 2026", photos: [PLACEHOLDER, PLACEHOLDER, PLACEHOLDER] },
];

export const eventName = (e: EventItem, lang: "da" | "en") =>
  lang === "da" && e.nameDa ? e.nameDa : e.name;

/** First frame of every clip, shown until it plays (public/…/<clip>.poster.jpg). */
export const posters: Record<string, string> = Object.fromEntries(
  events
    .flatMap((e) => [...(e.videos ?? []), ...(e.aftermovie ? [e.aftermovie] : [])])
    .map((v) => [v, v.replace(/\.mp4$/, ".poster.jpg")]),
);
