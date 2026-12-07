// What the truss, light and gear packages share. No three.js here: that is in ./3d.

export { metres, num } from "./format";

/** One part of a stage as every renderer sees it: its name and its box. */
export type Part<Kind extends string = string> = {
  id: string;
  /** The name doubles as the identity used for counting pieces (see `required`). */
  name: string;
  detail: string;
  kind: Kind;
  /** Bounding box in mm, y up (the front view). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Depth front to back in mm, for the 3D view; truss and lights know their own. */
  d?: number;
};

export const withNote = (detail: string, note?: string): string => (note ? `${detail} · ${note}` : detail);
