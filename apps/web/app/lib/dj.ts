import { shown } from "./dev.ts";
import type { Entry } from "./proof.ts";

// Everything on the DJ page (/dj) that shows the DJ can carry a night. Like proof.ts, every entry marked
// `placeholder: true` is only shown on the dev server, with a dashed yellow outline: replace the text and
// delete `placeholder: true` to make it live. An empty list hides its section completely.
//
// The DJ has played every event on the site, so "Har spillet til" lists all past events from events.json.

/** The DJ's name, shown as the page heading. */
export const djName: Entry = { text: "DJ Tutu" };

/** A few sentences about the DJ: how long, where, what kind of nights. */
export const djBio: Entry[] = shown<Entry>([
  {
    text: "DJ Tutu har 5 års erfaring bag pulten. Det startede på lokale barer i Barcelona, og siden har DJ Tutu også spillet i København. I dag står DJ Tutu bag musikken til alle Toppenberg & Niemanns fester og events.",
  },
]);

/** Hard facts as short label/value pairs ("År bag pulten: 5"). Never a number that is not true. */
export type Fact = { label: string; value: string; placeholder?: true };

export const djFacts: Fact[] = shown<Fact>([
  { label: "Spiller", value: "Hele aftenen, fra første gæst til sidste sang" },
  { label: "Erfaring", value: "5 år bag pulten" },
  { label: "Har spillet i", value: "Barcelona og København" },
  { label: "Udstyr", value: "Spiller på alt udstyr" },
]);

// ── Photos ────────────────────────────────────────────────────────────────────────────────────
// All photos of the DJ live in public/dj/. To add one: put the file in that folder and add a line below
// with its file name. The first two photos sit at the top of the page as prints (the first one wide, the second tall); the rest form the
// gallery, in this order. `alt` describes the photo (for screen readers and Google); `credit` is the
// photographer; `focus` is the point kept in view when the photo is cut to shape (CSS object-position).
//
// public/ is not in git: after adding photos, run `pnpm --filter web media:sync` before pushing.

export type DjPhoto = { file: string; alt?: string; credit?: string; focus?: string };

export const djPhotos: DjPhoto[] = [
  { file: "kampsax-sommerfest-2026.jpg", alt: "DJ Tutu bag pulten til Kampsax Sommerfest 2026", credit: "Wolle Paciorek", },
  { file: "DSC_0244.jpg", alt: "DJ Tutu med hovedtelefoner om halsen bag pulten" },
];

/** Public URL of a DJ photo. */
export const djPhotoSrc = (photo: DjPhoto) => `/dj/${photo.file}`;
