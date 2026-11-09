import { shown } from "./dev.ts";
import { largeTripod } from "./large-tripod.ts";
import { eventBySlug } from "./events.ts";
import { byLang, metres, type L } from "./i18n.ts";
import { uStage } from "./u-stage.ts";
import type { StageModel } from "./stage-model.ts";

/** One line in a package's "what is included" list. `detail` is the exact amount or model, when we state one. */
export type Included = { label: L; detail?: L };

/** One row of the specification table ("Lys: 8 stk."). `placeholder` marks a value that still has to be filled in. */
export type Spec = { label: L; value: L; placeholder?: true };

/**
 * A place to see the package in real life: an event page of ours (its cover photo and name are used
 * automatically), or any link to photos (Instagram, Google Photos ...) with its own label and picture.
 * An entry with only `placeholder` shows a marked empty slot.
 */
export type RealLife =
  | { event: string }
  | { url: string; label: L; image?: string }
  | { placeholder: true; label: L };

export type Package = {
  /** Used in the URL of the quote form (/kontakt?package=<slug>) and in analytics. */
  slug: string;
  name: L;
  /** What it costs, as shown on the card: "Fra 3.000 kr." or "Pris efter behov". */
  price: L;
  /** Picture on the card. The placeholder until there is a real photo of the package. */
  image: string;
  /** Who it is for: "50–100 personer". */
  guests: L;
  /** What the package contains, in the order the card lists it. */
  includes: Included[];
  /** The numbers: stage size, lights, speakers, power ... Shown as a table under the checklist. */
  specs: Spec[];
  /** Links to photos of this package in real life. */
  realLife: RealLife[];
  /**
   * True until Arthur and Fillip have confirmed exactly what is in the package. A draft card says so
   * on the page, so unconfirmed contents cannot go live unnoticed. Remove the flag once they are exact.
   */
  draft?: boolean;
  /** An empty template slot (not a real package yet): it is left out of the quote form's package list. */
  placeholder?: true;
};

const PLACEHOLDER = "/placeholder.svg";

const stageSize = (stage: StageModel): L =>
  byLang((l) =>
    l === "da"
      ? `${metres(l, stage.width)} bred × ${metres(l, stage.height)} høj`
      : `${metres(l, stage.width)} wide × ${metres(l, stage.height)} high`,
  );

const fill = (da: string, en: string): L => ({ da: `[${da}]`, en: `[${en}]` });

const common = (): Included[] => [
  { label: { da: "Truss-scene", en: "Truss stage" } },
  { label: { da: "Lys", en: "Lighting" } },
  { label: { da: "Lyd: højttalere og subwoofere", en: "Sound: speakers and subwoofers" } },
  { label: { da: "DJ hele aftenen", en: "DJ all night" } },
  { label: { da: "Lysmand, der kører lyset live", en: "A light technician running the lights live" } },
  { label: { da: "Opsætning og nedtagning", en: "Setup and strike" } },
];

// The rows every package shows, in this order. Values we cannot know are `[ … ]` placeholders.
const specs = (stage?: StageModel): Spec[] => shown<Spec>([
  stage
    ? { label: { da: "Scenemål", en: "Stage size" }, value: stageSize(stage) }
    : { label: { da: "Scenemål", en: "Stage size" }, value: fill("udfyld", "fill in"), placeholder: true },
  { label: { da: "Lys", en: "Lights" }, value: fill("antal og type", "number and type"), placeholder: true },
  { label: { da: "Højttalere", en: "Speakers" }, value: fill("modeller og antal", "models and number"), placeholder: true },
  { label: { da: "Strøm", en: "Power" }, value: fill("behov", "requirement"), placeholder: true },
  { label: { da: "Opbygning", en: "Setup time" }, value: fill("tid", "time"), placeholder: true },
]);

const noPhotosYet: RealLife[] = shown<Extract<RealLife, { placeholder?: true }>>([
  {
    placeholder: true,
    label: fill("link til billeder af denne pakke i virkeligheden", "link to photos of this package in real life"),
  },
]);

// ─────────────────────────────────────────────────────────────────────────────────────────────
// TEMPLATE for one package. Copy a block, fill it in, and keep or delete the `draft` flag:
//
//   {
//     slug: "min-pakke",                                  // used in the quote link; lowercase, dashes
//     name: { da: "Navn", en: "Name" },
//     price: { da: "Fra 4.500 kr.", en: "From DKK 4,500" },
//     image: "/gear/stages/min-pakke.jpg",                // a file in public/; /placeholder.svg until then
//     guests: { da: "80–150 personer", en: "80–150 people" },
//     includes: [ { label: { da: "…", en: "…" }, detail: { da: "…", en: "…" } } ],
//     specs: [ { label: { da: "Lys", en: "Lights" }, value: { da: "8 stk.", en: "8 pcs" } } ],
//     realLife: [
//       { event: "kampsax-sommerfest-2026" },             // an event page of ours: cover photo and name are automatic
//       { url: "https://…", label: { da: "Billeder på Instagram", en: "Photos on Instagram" } },
//     ],
//   },
// ─────────────────────────────────────────────────────────────────────────────────────────────
export const packages: Package[] = shown<Package>([
  {
    slug: "u-scene",
    name: uStage.name,
    price: { da: "Fra 3.000 kr.", en: "From DKK 3,000" },
    image: PLACEHOLDER,
    guests: { da: "50–100 personer", en: "50–100 people" },
    includes: common(),
    specs: specs(uStage),
    realLife: noPhotosYet,
    draft: true,
  },
  {
    slug: "stor-tripod",
    name: largeTripod.name,
    price: { da: "Pris efter behov", en: "Priced to your event" },
    image: PLACEHOLDER,
    guests: { da: "150–300 personer", en: "150–300 people" },
    includes: common(),
    specs: specs(largeTripod),
    realLife: noPhotosYet,
    draft: true,
  },
  {
    slug: "pakke-3",
    name: fill("Pakke 3: navn", "Package 3: name"),
    price: fill("pris", "price"),
    image: PLACEHOLDER,
    guests: fill("antal gæster", "guest range"),
    includes: common(),
    specs: specs(),
    realLife: noPhotosYet,
    draft: true,
    placeholder: true,
  },
  {
    slug: "pakke-4",
    name: fill("Pakke 4: navn", "Package 4: name"),
    price: fill("pris", "price"),
    image: PLACEHOLDER,
    guests: fill("antal gæster", "guest range"),
    includes: common(),
    specs: specs(),
    realLife: noPhotosYet,
    draft: true,
    placeholder: true,
  },
]);

// An event named in `realLife` must exist, or the build fails instead of showing a dead link.
for (const pkg of packages) {
  for (const entry of pkg.realLife) {
    if ("event" in entry && !eventBySlug(entry.event)) throw new Error(`Package "${pkg.slug}" links to unknown event "${entry.event}"`);
  }
}

export const packageBySlug = (slug: string | null | undefined) => packages.find((p) => p.slug === slug);
