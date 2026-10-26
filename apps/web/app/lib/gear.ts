import { PROFILE, type StageModel } from "./stage-model.ts";
import { largeTripod } from "./large-tripod.ts";
import { uStage } from "./u-stage.ts";

export type Spec = { label: string; value: string };
export type GearItem = {
  name: string;
  src?: string;
  quantity?: number;
  /** Supported audience size, shown under the card title. */
  capacity?: string;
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

// Typical F34-class square truss figures (generic published values, not measured
// from our own pieces).
const f34: Spec[] = [
  { label: "Profile", value: "290 × 290 mm" },
  { label: "Chords", value: "Ø50 × 2 mm aluminium" },
  { label: "Braces", value: "Ø20 mm" },
];
const straight = (mm: number, quantity: number) => ({
  quantity,
  specs: [{ label: "Length", value: `${mm} mm` }, ...f34],
});

// Fail loudly if a stage diagram needs more pieces than the inventory lists.
const stocked = (name: string, quantity: number) => {
  for (const stage of [uStage, largeTripod]) {
    const need = stage.required.get(name) ?? 0;
    if (need > quantity) {
      throw new Error(`${stage.name} needs ${need}× "${name}" but inventory has ${quantity}`);
    }
  }
  return quantity;
};

const m = (mm: number) => `${mm / 1000} m`;

export const sections: GearSection[] = [
  {
    title: "Configurations",
    items: [
      {
        name: "U-shaped stage",
        model: uStage,
        capacity: "50–100 people",
        specs: [
          { label: "Overall", value: `${m(uStage.width)} wide × ${m(uStage.height)} high` },
          { label: "Uses", value: uStage.summary.join(", ") },
          { label: "Profile", value: `${PROFILE} × ${PROFILE} mm` },
        ],
      },
      {
        name: "Large tripod",
        model: largeTripod,
        capacity: "150–300 people",
        specs: [
          { label: "Overall", value: `${m(largeTripod.width)} wide × ${m(largeTripod.height)} high` },
          { label: "Uses", value: largeTripod.summary.join(", ") },
          { label: "Profile", value: `${PROFILE} × ${PROFILE} mm` },
        ],
      },
    ],
  },
  {
    title: "Lights",
    items: [
      item("lights", "prolights-fury-400s-moving-head.jpg", "Prolights Fury 400S moving head", { quantity: stocked("Prolights Fury 400S moving head", 4) }),
      item("lights", "led-flat-par-rgb.jpg", "LED flat par RGB", { quantity: 1 }),
      item("lights", "euro-light-long.jpg", "Euro light, long", { quantity: stocked("Euro light, long", 8), specs: [{ label: "Length", value: "1 m" }, { label: "Segments", value: "4" }] }),
      item("lights", "euro-light-short.jpg", "Euro light, short", { quantity: stocked("Euro light, short", 6), specs: [{ label: "Length", value: "50 cm" }, { label: "Segments", value: "1" }] }),
      item("lights", "stariville.jpg", "Stairville", { quantity: 2, specs: [{ label: "Length", value: "1 m" }, { label: "Segments", value: "8" }] }),
    ],
  },
  {
    title: "Truss",
    items: [
      item("truss", "truss-straight-section.jpg", "Straight section, 2.5 m", straight(2500, stocked("Straight section, 2.5 m", 12))),
      item("truss", "truss-straight-section.jpg", "Straight section, 80 cm", straight(800, stocked("Straight section, 80 cm", 4))),
      item("truss", "truss-straight-section.jpg", "Straight section, 60 cm", straight(600, 4)),
      item("truss", "truss-corner-2way-90deg.jpg", "2-way 90° corner", {
        quantity: stocked("2-way 90° corner", 4),
        specs: [{ label: "Legs", value: "500 × 500 mm" }, ...f34],
      }),
      item("truss", "truss-junction-3way-t.jpg", "3-way T junction", {
        quantity: stocked("3-way T junction", 1),
        specs: f34,
      }),
      item("truss", "truss-junction-4way-nixpro.jpg", "4-way junction (Nixpro)", {
        quantity: 1,
        specs: [
          { label: "Size", value: "500 × 500 × 290 mm" },
          { label: "Weight", value: "about 8.8 kg" },
          ...f34,
        ],
      }),
    ],
  },
  {
    title: "Sound",
    items: [
      item("sound", "jbl-active-speaker.jpg", "JBL active speaker", { quantity: 2 }),
      item("sound", "subwoofer-cabinet.jpg", "Cubo subwoofer", { quantity: 2 }),
    ],
  },
];
