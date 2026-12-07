/** How many of each truss piece we own, by piece id. The website lists them; the truss editor builds with no more. */
export const TRUSS_STOCK: Record<string, number> = {
  "straight-2500": 12,
  "straight-800": 4,
  "straight-600": 4,
  corner: 4,
  tee: 1,
  cross: 1,
};
