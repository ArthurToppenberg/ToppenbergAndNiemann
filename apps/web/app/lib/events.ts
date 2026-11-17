import data from "./events.json" with { type: "json" };
import { assertEventSlugs } from "./routes.ts";
import { isUpcoming, todayInCopenhagen } from "./event-dates.ts";

/** One entry in events.json: everything about an event except its photos and videos. */
export type EventMeta = {
  /** The event's address: tnevents.dk/<slug>. */
  slug: string;
  name: string;
  /** The day it happens, "YYYY-MM-DD". The event moves to "previous" the day after. */
  date: string;
  /** Optional picture for the event page (and, if it is a jpg or png, the share preview). Until there is a real one: /placeholder.svg. */
  image?: string;
  /** Optional ticket link; the event page shows a button only when this is set. */
  ticketUrl?: string;
  /** Optional link to the event's Facebook page; the event page shows a button only when this is set. */
  facebookUrl?: string;
  /** Picture on the event's card on the home page. Defaults to the first real photo, then the first video's still. */
  cover?: string;
  /** One or two sentences on what we delivered (type of event, guests, scope). The card and the event page show it only when set. */
  summary?: string;
  /** Where it takes place, e.g. "Kampsax Kollegiet, Kongens Lyngby". Search engines only accept Event markup with a location, so the page leaves the markup out until this is set. */
  venue?: string;
  /** Optional effect drawn behind the event page, e.g. falling snow for a winter party. */
  effect?: "snow";
};

export type EventMedia = {
  photos: string[];
  videos?: string[];
  /** Full-length after movie, played in a modal from a button by the title. */
  aftermovie?: string;
};

export type EventItem = EventMeta & EventMedia;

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

const media: Record<string, EventMedia> = {
  "kampsax-sommerfest-2026": {
    aftermovie: "/events/kampsax-sommerfest-2026/videos/aftermovie-v2.mp4",
    photos: photos("kampsax-sommerfest-2026", [
      "toppenbergDJ.jpg",
      ...numbered("kampsax_sensommerfest_", range(1, 106), "jpg", 3),
    ]),
  },
  "egmond-vennefest-2026": {
    photos: photos("egmond-vennefest-2026", numbered("egmond-vennefest-2026-", range(1, 8), "jpg", 2)),
  },
  "pitbull-2026": {
    photos: [],
    videos: videos("pitbull-2026", [
      "att.S_N-slklcPxxuVgG04fH1RGhae2HeDBotHrGDilaOPc.mp4",
      "att.nOBwBzuTdmnYieVIWvWmmnpzUY8YTG4wt9iftY3ZKEE.mp4",
      "att.-ZYZ00dUOUKkord3Ugcw6H-u_I2oMdZPtaSxpYsq5bQ.mp4"
    ]),
  },
  "sensommer-2026": {
    photos: [],
    videos: videos("sensommer-2026", ["crowd.mp4"]),
  },
  "kampsax-bbq-2026": {
    photos: photos("kampsax-bbq-2026", numbered("party-", [1, 5, 10, 15, 20, 23], "jpg", 2)),
  },
  "international-night-2026": {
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
  "marathon-bar-2026": { photos: [PLACEHOLDER, PLACEHOLDER, PLACEHOLDER] },
};

const metas = data as EventMeta[];
assertEventSlugs(metas.map((m) => m.slug));
for (const slug of Object.keys(media)) {
  if (!metas.some((m) => m.slug === slug)) throw new Error(`events.ts has media for "${slug}" but events.json has no such event`);
}

/** Every event, newest first. An event with no entry in `media` (an upcoming one) has no photos yet. */
export const events: EventItem[] = metas
  .map((meta): EventItem => ({ ...(media[meta.slug] ?? { photos: [] }), ...meta }))
  .sort((a, b) => b.date.localeCompare(a.date));

export const eventBySlug = (slug: string) => events.find((e) => e.slug === slug);

/**
 * Splits the events around today's date in Copenhagen: `upcoming` is soonest first, `past` newest first.
 * Pages call this while they render and are revalidated hourly, so an event moves from one list
 * to the other on its own the day after it happens.
 */
export function splitEvents(today = todayInCopenhagen()) {
  const upcoming = events.filter((e) => isUpcoming(e.date, today)).reverse();
  const past = events.filter((e) => !isUpcoming(e.date, today));
  return { upcoming, past };
}

/**
 * The picture that stands for an event on the home page: the chosen `cover`, else the first real
 * photo, else the still of its first video, else the placeholder (until the event has real pictures).
 */
export function coverOf(e: EventItem): string {
  if (e.cover) return e.cover;
  const photo = e.photos.find((p) => p !== PLACEHOLDER);
  if (photo) return photo;
  const clip = e.videos?.[0] ?? e.aftermovie;
  return (clip && posters[clip]) || PLACEHOLDER;
}

/** First frame of every clip, shown until it plays (public/…/<clip>.poster.jpg). */
export const posters: Record<string, string> = Object.fromEntries(
  events
    .flatMap((e) => [...(e.videos ?? []), ...(e.aftermovie ? [e.aftermovie] : [])])
    .map((v) => [v, v.replace(/\.mp4$/, ".poster.jpg")]),
);
