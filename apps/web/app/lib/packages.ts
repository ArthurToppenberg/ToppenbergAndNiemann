import { shown } from "./dev.ts";
import { eventBySlug } from "./events.ts";
import { metres } from "./routes.ts";
import { largeTripod, uStage } from "./stages.ts";
import type { PartKind, StageModel } from "@app/stage";

/** One line in a package's "what is included" list. `detail` is the exact amount or model, when we state one. */
export type Included = { label: string; detail?: string };

/** One row of the specification table ("Lys: 8 stk."). `placeholder` marks a value that still has to be filled in. */
export type Spec = { label: string; value: string; placeholder?: true };

export type Package = {
  /** Used in the URL of the quote form (/kontakt?package=<slug>) and in analytics. */
  slug: string;
  name: string;
  /** What it costs, as shown on the card: "Fra 3.000 kr." or "Pris efter behov". */
  price: string;
  /** Picture on the card. The placeholder until there is a real photo of the package. */
  image: string;
  /** The stage drawn from its model; shown on the card instead of the placeholder until there is a photo. */
  stage?: StageModel;
  /** Who it is for: "50–100 personer". */
  guests: string;
  /** What the package contains, in the order the card lists it. */
  includes: Included[];
  /** The numbers: stage size, lights, speakers, power ... Shown as a table under the checklist. */
  specs: Spec[];
  /** Slugs of the events (events.json) that used this stage; the card links to each with its cover photo and name. */
  events: string[];
  /**
   * True until Arthur and Fillip have confirmed exactly what is in the package. A draft card says so
   * on the page, so unconfirmed contents cannot go live unnoticed. Remove the flag once they are exact.
   */
  draft?: boolean;
  /** An empty template slot (not a real package yet): it is left out of the quote form's package list. */
  placeholder?: true;
};

const PLACEHOLDER = "/placeholder.svg";

const stageSize = (stage: StageModel): string => `${metres(stage.width)} bred × ${metres(stage.height)} høj`;

const fill = (text: string): string => `[${text}]`;

const LIGHT_KINDS: PartKind[] = ["euro", "stairville", "par", "moving"];

/** The lights stated on the card, counted by name from the stage model ("2 Euro-lys, lang, 2 Stairville"). */
const stageLights = (stage: StageModel): string | undefined => {
  const counts = new Map<string, number>();
  for (const p of stage.parts) {
    if (LIGHT_KINDS.includes(p.kind)) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
  }
  const lines = [...counts].map(([name, n]) => `${n} × ${name}`);
  return lines.length > 0 ? lines.join(", ") : undefined;
};

const common = (): Included[] => [
  { label: "Truss-scene" },
  { label: "Lys" },
  { label: "Lyd: højttalere og subwoofere" },
  { label: "DJ hele aftenen" },
  { label: "Lysmand, der kører lyset live" },
  { label: "Opsætning og nedtagning" },
];

// The rows every package shows, in this order. Values we cannot know are `[ … ]` placeholders.
const specs = (stage?: StageModel, power?: string, crew?: string): Spec[] => shown<Spec>([
  stage
    ? { label: "Scenemål", value: stageSize(stage) }
    : { label: "Scenemål", value: fill("udfyld"), placeholder: true },
  (stage && stageLights(stage))
    ? { label: "Lys", value: stageLights(stage)! }
    : { label: "Lys", value: fill("antal og type"), placeholder: true },
  { label: "Røgmaskine", value: "Kan tilkøbes for 500 kr." },
  { label: "Højttalere", value: "Efter behov og lokalets størrelse" },
  power
    ? { label: "Strøm", value: power }
    : { label: "Strøm", value: fill("behov"), placeholder: true },
  crew
    ? { label: "Opsætning og nedtagning", value: crew }
    : { label: "Opsætning og nedtagning", value: fill("tid"), placeholder: true },
]);

// ─────────────────────────────────────────────────────────────────────────────────────────────
// TEMPLATE for one package. Copy a block, fill it in, and keep or delete the `draft` flag:
//
//   {
//     slug: "min-pakke",                                  // used in the quote link; lowercase, dashes
//     name: "Navn",
//     price: "Fra 4.500 kr.",
//     image: "/gear/stages/min-pakke.jpg",                // a file in public/; /placeholder.svg until then
//     guests: "80–150 personer",
//     includes: [ { label: "…", detail: "…" } ],
//     specs: [ { label: "Lys", value: "8 stk." } ],
//     events: ["kampsax-sommerfest-2026"],                // events that used this stage; cover photo and name are automatic
//   },
// ─────────────────────────────────────────────────────────────────────────────────────────────
export const packages: Package[] = shown<Package>([
  {
    slug: "bar-standard",
    name: "Bar Standard",
    price: "Fra 3.000 kr.",
    image: PLACEHOLDER,
    stage: uStage,
    guests: "50–100 personer",
    includes: common(),
    specs: specs(uStage, "Min. 1 × 10 A, 220 V", "1 time til opsætning, 1 time til nedtagning"),
    events: [],
    draft: true,
  },
  {
    slug: "festival-standard",
    name: "Festival Standard",
    price: "Pris efter behov",
    image: PLACEHOLDER,
    stage: largeTripod,
    guests: "150–300 personer",
    includes: common(),
    specs: specs(largeTripod, "Min. 1 × 16 A, 220 V", "2 timer til opsætning, 2 timer til nedtagning"),
    events: [],
    draft: true,
  },
  {
    slug: "pakke-3",
    name: fill("Pakke 3: navn"),
    price: fill("pris"),
    image: PLACEHOLDER,
    guests: fill("antal gæster"),
    includes: common(),
    specs: specs(),
    events: [],
    draft: true,
    placeholder: true,
  },
  {
    slug: "pakke-4",
    name: fill("Pakke 4: navn"),
    price: fill("pris"),
    image: PLACEHOLDER,
    guests: fill("antal gæster"),
    includes: common(),
    specs: specs(),
    events: [],
    draft: true,
    placeholder: true,
  },
]);

// An event named in `events` must exist, or the build fails instead of showing a dead link.
for (const pkg of packages) {
  for (const slug of pkg.events) {
    if (!eventBySlug(slug)) throw new Error(`Package "${pkg.slug}" links to unknown event "${slug}"`);
  }
}

export const packageBySlug = (slug: string | null | undefined) => packages.find((p) => p.slug === slug);
