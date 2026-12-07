import { straightName } from "./model";

/** How many of each truss piece we own, by part name. The website lists them; the truss editor builds with no more. */
export const TRUSS_STOCK: Record<string, number> = {
  [straightName(2500)]: 12,
  [straightName(800)]: 4,
  [straightName(600)]: 4,
  "2-vejs 90°-hjørne": 4,
  "3-vejs T-samling": 1,
  "4-vejs samling (Nixpro)": 1,
};
