export type GearItem = { name: string; src: string };
export type GearSection = { title: string; items: GearItem[] };

const item = (folder: string, file: string, name: string) => ({
  name,
  src: `/catalog/${folder}/${file}`,
});

export const sections: GearSection[] = [
  {
    title: "Configurations",
    items: [{ name: "Coming soon", src: "/placeholder.svg" }],
  },
  {
    title: "Lights",
    items: [
      item("lights", "prolights-fury-400s-moving-head.jpg", "Prolights Fury 400S moving head"),
      item("lights", "led-flat-par-rgb.jpg", "LED flat par RGB"),
      item("lights", "euro-light-long.jpg", "Euro light, long"),
      item("lights", "euro-light-short.jpg", "Euro light, short"),
      item("lights", "stariville.jpg", "Stairville"),
    ],
  },
  {
    title: "Truss",
    items: [
      item("truss", "truss-straight-section.jpg", "Straight section"),
      item("truss", "truss-corner-2way-90deg.jpg", "2-way 90° corner"),
      item("truss", "truss-junction-3way-t.jpg", "3-way T junction"),
      item("truss", "truss-junction-4way-nixpro.jpg", "4-way junction (Nixpro)"),
    ],
  },
  {
    title: "Sound",
    items: [
      item("sound", "jbl-active-speaker.jpg", "JBL active speaker"),
      item("sound", "subwoofer-cabinet.jpg", "Subwoofer cabinet"),
    ],
  },
];
