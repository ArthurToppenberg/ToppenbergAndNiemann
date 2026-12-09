import { metres } from "./routes.ts";
import type { StageModel } from "./stage";
import { fixtureById, LIGHT_STOCK } from "@app/fixtures";
import { PROFILE, TRUSS_STOCK, straightName } from "@app/truss";
import { largeTripod, uStage, uStageRotated } from "./stages.ts";

export type Spec = { label: string; value: string };
export type GearItem = {
  name: string;
  src?: string;
  quantity?: number;
  /** Supported audience size, shown under the card title. */
  capacity?: string;
  /** Starting price, shown under the capacity. */
  price?: string;
  /** Marks the price as including the light technician and DJ. */
  priceIncludesCrew?: boolean;
  /** Shown behind the info icon on the card. */
  specs?: Spec[];
  /** Renders an interactive diagram instead of an image. */
  model?: StageModel;
};
export type GearSection = { title: string; items: GearItem[] };

const item = (
  folder: string,
  file: string,
  name: string,
  extra: Pick<GearItem, "quantity" | "specs"> = {},
): GearItem => ({
  name,
  src: `/catalog/${folder}/${file}`,
  ...extra,
});

const label = {
  profile: "Profil",
  chords: "Hovedrør",
  braces: "Diagonaler",
  length: "Længde",
  legs: "Ben",
  size: "Størrelse",
  weight: "Vægt",
  segments: "Segmenter",
  overall: "Samlet",
  uses: "Består af",
  woofer: "Woofer",
  power: "Effekt",
  maxSpl: "Maks. lydtryk",
  response: "Frekvensgang",
  enclosure: "Kabinet",
  dimensions: "Mål (H × B × D)",
};

// Typical F34-class square truss figures (generic published values, not measured
// from our own pieces).
const f34: Spec[] = [
  { label: label.profile, value: "290 × 290 mm" },
  { label: label.chords, value: "Ø50 × 2 mm aluminium" },
  { label: label.braces, value: "Ø20 mm" },
];
const straight = (mm: number, quantity: number) => ({
  quantity,
  specs: [{ label: label.length, value: `${mm} mm` }, ...f34],
});

const STAIRVILLE_NAME = fixtureById("stairville")!.name;

// Fail loudly if a stage diagram needs more pieces than the inventory lists.
const stocked = (name: string, quantity: number) => {
  for (const stage of [uStage, uStageRotated, largeTripod]) {
    const need = stage.required.get(name) ?? 0;
    if (need > quantity) {
      throw new Error(`${stage.name} needs ${need}× "${name}" but inventory has ${quantity}`);
    }
  }
  return quantity;
};

const stageSpecs = (stage: StageModel): Spec[] => [
  {
    label: label.overall,
    value: `${metres(stage.width)} bred × ${metres(stage.height)} høj`,
  },
  { label: label.uses, value: stage.summary.join(", ") },
  { label: label.profile, value: `${PROFILE} × ${PROFILE} mm` },
];

// Published JBL EON700-series figures.
const eon = (inches: number, spl: number, response: string, dims: string, kg: number): Spec[] => [
  { label: label.woofer, value: `${inches}"` },
  { label: label.power, value: "1300 W peak / 650 W kontinuerlig" },
  { label: label.maxSpl, value: `${spl} dB` },
  { label: label.response, value: response },
  { label: label.dimensions, value: `${dims} mm` },
  { label: label.weight, value: `ca. ${String(kg).replace(".", ",")} kg` },
];

const lightBar = (length: string, segments: number): Spec[] => [
  { label: label.length, value: length },
  { label: label.segments, value: String(segments) },
];

export const sections: GearSection[] = [
  {
    title: "Scener",
    items: [
      {
        name: uStage.name,
        model: uStage,
        capacity: "50–100 personer",
        price: "Fra 3.000 kr.",
        priceIncludesCrew: true,
        specs: stageSpecs(uStage),
      },
      {
        name: largeTripod.name,
        model: largeTripod,
        capacity: "150–300 personer",
        price: "Pris efter behov",
        specs: stageSpecs(largeTripod),
      },
    ],
  },
  {
    title: "Lys",
    items: [
      item("lights", "prolights-fury-400s-moving-head.jpg", "Prolights Fury 400S moving head", { quantity: stocked("Prolights Fury 400S moving head", 4) }),
      item("lights", "led-flat-par-rgb.jpg", "LED flat par RGB", { quantity: stocked("LED flat par RGB", 1) }),
      item("lights", "euro-light-long.jpg", "Euro-lys, lang", { quantity: stocked("Euro-lys, lang", 8), specs: lightBar("1 m", 4) }),
      item("lights", "euro-light-short.jpg", "Euro-lys, kort", { quantity: stocked("Euro-lys, kort", 6), specs: lightBar("50 cm", 1) }),
      item("lights", "stariville.jpg", STAIRVILLE_NAME, { quantity: stocked(STAIRVILLE_NAME, LIGHT_STOCK.stairville), specs: lightBar("1 m", 8) }),
      // TODO: swap in a real photo (e.g. /catalog/lights/smoke-machine.jpg), and add quantity and model.
      { name: "Røgmaskine", src: "/placeholder.svg" },
    ],
  },
  {
    title: "Truss",
    items: [
      item("truss", "truss-straight-section.jpg", straightName(2500), straight(2500, stocked("Lige sektion, 2,5 m", TRUSS_STOCK["straight-2500"]))),
      item("truss", "truss-straight-section.jpg", straightName(800), straight(800, stocked("Lige sektion, 80 cm", TRUSS_STOCK["straight-800"]))),
      item("truss", "truss-straight-section.jpg", straightName(600), straight(600, stocked("Lige sektion, 60 cm", TRUSS_STOCK["straight-600"]))),
      item("truss", "truss-corner-2way-90deg.jpg", "2-vejs 90°-hjørne", {
        quantity: stocked("2-vejs 90°-hjørne", TRUSS_STOCK.corner),
        specs: [{ label: label.legs, value: "500 × 500 mm" }, ...f34],
      }),
      item("truss", "truss-junction-3way-t.jpg", "3-vejs T-samling", {
        quantity: stocked("3-vejs T-samling", TRUSS_STOCK.tee),
        specs: f34,
      }),
      item("truss", "truss-junction-4way-nixpro.jpg", "4-vejs samling (Nixpro)", {
        quantity: stocked("4-vejs samling (Nixpro)", TRUSS_STOCK.cross),
        specs: [
          { label: label.size, value: "500 × 500 × 290 mm" },
          { label: label.weight, value: "ca. 8,8 kg" },
          ...f34,
        ],
      }),
    ],
  },
  {
    title: "Lyd",
    items: [
      item("sound", "jbl-active-speaker.jpg", "JBL EON710", {
        quantity: stocked("JBL EON710", 4),
        specs: eon(10, 125, "65 Hz – 20 kHz (±3 dB)", "587 × 332 × 300", 11.9),
      }),
      item("sound", "jbl-active-speaker.jpg", "JBL EON712", {
        quantity: stocked("JBL EON712", 2),
        specs: eon(12, 127, "60 Hz – 20 kHz (-3 dB)", "669 × 382 × 324", 14.5),
      }),
      item("sound", "subwoofer-cabinet.jpg", "18 inch subwoofer", {
        quantity: stocked("18 inch subwoofer", 2),
        specs: [
          { label: label.power, value: "3000 W" },
          { label: label.maxSpl, value: "120 dB peak" },
          { label: label.response, value: "40 – 110 Hz" },
          { label: label.enclosure, value: "Hybrid (båndpas-horn)" },
          { label: label.dimensions, value: "620 × 620 × 650 mm" },
          { label: label.weight, value: "ca. 40 kg" },
        ],
      }),
    ],
  },
];
