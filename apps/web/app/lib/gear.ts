import { byLang, metres, same, type L } from "./i18n.ts";
import { PROFILE, straightName, type StageModel } from "./stage-model.ts";
import { largeTripod } from "./large-tripod.ts";
import { uStage } from "./u-stage.ts";

export type Spec = { label: L; value: L };
export type GearItem = {
  name: L;
  src?: string;
  quantity?: number;
  /** Supported audience size, shown under the card title. */
  capacity?: L;
  /** Starting price, shown under the capacity. */
  price?: L;
  /** Marks the price as including the light technician and DJ. */
  priceIncludesCrew?: boolean;
  /** Shown behind the info icon on the card. */
  specs?: Spec[];
  /** Renders an interactive diagram instead of an image. */
  model?: StageModel;
};
export type GearSection = { title: L; items: GearItem[] };

const item = (
  folder: string,
  file: string,
  name: L,
  extra: Pick<GearItem, "quantity" | "specs"> = {},
): GearItem => ({
  name,
  src: `/catalog/${folder}/${file}`,
  ...extra,
});

const label = {
  profile: { da: "Profil", en: "Profile" },
  chords: { da: "Hovedrør", en: "Chords" },
  braces: { da: "Diagonaler", en: "Braces" },
  length: { da: "Længde", en: "Length" },
  legs: { da: "Ben", en: "Legs" },
  size: { da: "Størrelse", en: "Size" },
  weight: { da: "Vægt", en: "Weight" },
  segments: { da: "Segmenter", en: "Segments" },
  overall: { da: "Samlet", en: "Overall" },
  uses: { da: "Består af", en: "Uses" },
  woofer: { da: "Woofer", en: "Woofer" },
  power: { da: "Effekt", en: "Power" },
  maxSpl: { da: "Maks. lydtryk", en: "Max SPL" },
  response: { da: "Frekvensgang", en: "Frequency response" },
  dimensions: { da: "Mål (H × B × D)", en: "Dimensions (H × W × D)" },
} satisfies Record<string, L>;

// Typical F34-class square truss figures (generic published values, not measured
// from our own pieces).
const f34: Spec[] = [
  { label: label.profile, value: same("290 × 290 mm") },
  { label: label.chords, value: { da: "Ø50 × 2 mm aluminium", en: "Ø50 × 2 mm aluminium" } },
  { label: label.braces, value: same("Ø20 mm") },
];
const straight = (mm: number, quantity: number) => ({
  quantity,
  specs: [{ label: label.length, value: same(`${mm} mm`) }, ...f34],
});

// Fail loudly if a stage diagram needs more pieces than the inventory lists.
const stocked = (name: string, quantity: number) => {
  for (const stage of [uStage, largeTripod]) {
    const need = stage.required.get(name) ?? 0;
    if (need > quantity) {
      throw new Error(`${stage.name.en} needs ${need}× "${name}" but inventory has ${quantity}`);
    }
  }
  return quantity;
};

const stageSpecs = (stage: StageModel): Spec[] => [
  {
    label: label.overall,
    value: byLang((l) =>
      l === "da"
        ? `${metres(l, stage.width)} bred × ${metres(l, stage.height)} høj`
        : `${metres(l, stage.width)} wide × ${metres(l, stage.height)} high`,
    ),
  },
  { label: label.uses, value: byLang((l) => stage.summary.map((s) => s[l]).join(", ")) },
  { label: label.profile, value: same(`${PROFILE} × ${PROFILE} mm`) },
];

// Published JBL EON700-series figures.
const eon = (inches: number, spl: number, response: string, dims: string, kg: number): Spec[] => [
  { label: label.woofer, value: same(`${inches}"`) },
  { label: label.power, value: { da: "1300 W peak / 650 W kontinuerlig", en: "1300 W peak / 650 W continuous" } },
  { label: label.maxSpl, value: same(`${spl} dB`) },
  { label: label.response, value: same(response) },
  { label: label.dimensions, value: same(`${dims} mm`) },
  { label: label.weight, value: { da: `ca. ${String(kg).replace(".", ",")} kg`, en: `about ${kg} kg` } },
];

const light = (en: string, da: string): L => ({ da, en });
const lightBar = (length: L, segments: number): Spec[] => [
  { label: label.length, value: length },
  { label: label.segments, value: same(String(segments)) },
];

export const sections: GearSection[] = [
  {
    title: { da: "Scener", en: "Stages" },
    items: [
      {
        name: uStage.name,
        model: uStage,
        capacity: { da: "50–100 personer", en: "50–100 people" },
        price: { da: "Fra 3.000 kr.", en: "From DKK 3,000" },
        priceIncludesCrew: true,
        specs: stageSpecs(uStage),
      },
      {
        name: largeTripod.name,
        model: largeTripod,
        capacity: { da: "150–300 personer", en: "150–300 people" },
        price: { da: "Pris efter behov", en: "Priced to your event" },
        specs: stageSpecs(largeTripod),
      },
    ],
  },
  {
    title: { da: "Lys", en: "Lights" },
    items: [
      item("lights", "prolights-fury-400s-moving-head.jpg", same("Prolights Fury 400S moving head"), { quantity: stocked("Prolights Fury 400S moving head", 4) }),
      item("lights", "led-flat-par-rgb.jpg", same("LED flat par RGB"), { quantity: 1 }),
      item("lights", "euro-light-long.jpg", light("Euro light, long", "Euro-lys, lang"), { quantity: stocked("Euro light, long", 8), specs: lightBar(same("1 m"), 4) }),
      item("lights", "euro-light-short.jpg", light("Euro light, short", "Euro-lys, kort"), { quantity: stocked("Euro light, short", 6), specs: lightBar(same("50 cm"), 1) }),
      item("lights", "stariville.jpg", same("Stairville"), { quantity: 2, specs: lightBar(same("1 m"), 8) }),
      // TODO: swap in a real photo (e.g. /catalog/lights/smoke-machine.jpg), and add quantity and model.
      { name: { da: "Røgmaskine", en: "Smoke machine" }, src: "/placeholder.svg" },
    ],
  },
  {
    title: { da: "Truss", en: "Truss" },
    items: [
      item("truss", "truss-straight-section.jpg", straightName(2500), straight(2500, stocked("Straight section, 2.5 m", 12))),
      item("truss", "truss-straight-section.jpg", straightName(800), straight(800, stocked("Straight section, 80 cm", 4))),
      item("truss", "truss-straight-section.jpg", straightName(600), straight(600, 4)),
      item("truss", "truss-corner-2way-90deg.jpg", { da: "2-vejs 90°-hjørne", en: "2-way 90° corner" }, {
        quantity: stocked("2-way 90° corner", 4),
        specs: [{ label: label.legs, value: same("500 × 500 mm") }, ...f34],
      }),
      item("truss", "truss-junction-3way-t.jpg", { da: "3-vejs T-samling", en: "3-way T junction" }, {
        quantity: stocked("3-way T junction", 1),
        specs: f34,
      }),
      item("truss", "truss-junction-4way-nixpro.jpg", { da: "4-vejs samling (Nixpro)", en: "4-way junction (Nixpro)" }, {
        quantity: 1,
        specs: [
          { label: label.size, value: same("500 × 500 × 290 mm") },
          { label: label.weight, value: { da: "ca. 8,8 kg", en: "about 8.8 kg" } },
          ...f34,
        ],
      }),
    ],
  },
  {
    title: { da: "Lyd", en: "Sound" },
    items: [
      item("sound", "jbl-active-speaker.jpg", same("JBL EON710"), {
        quantity: 4,
        specs: eon(10, 125, "65 Hz – 20 kHz (±3 dB)", "587 × 332 × 300", 11.9),
      }),
      item("sound", "jbl-active-speaker.jpg", same("JBL EON712"), {
        quantity: 2,
        specs: eon(12, 127, "60 Hz – 20 kHz (-3 dB)", "669 × 382 × 324", 14.5),
      }),
      item("sound", "subwoofer-cabinet.jpg", same("18 inch subwoofer"), {
        quantity: 2,
        specs: [
          { label: label.power, value: same("3000 W") },
          { label: label.maxSpl, value: { da: "120 dB peak", en: "120 dB peak" } },
          { label: label.response, value: same("35 – 100 Hz") },
          { label: label.dimensions, value: { da: "ca. 600 × 600 × 600 mm", en: "about 600 × 600 × 600 mm" } },
          { label: label.weight, value: { da: "ca. 40 kg", en: "about 40 kg" } },
        ],
      }),
    ],
  },
];
