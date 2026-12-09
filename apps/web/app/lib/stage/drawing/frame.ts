// What every 2D drawing shares: the frame that maps stage mm onto the SVG, and the colours of a cabinet.

import type { ReactNode } from "react";
import type { Part } from "@app/render";

/** Maps stage mm to SVG px: `S` px per mm, y up from the floor line at `floor`. */
export type Frame = { S: number; floor: number; X: (mm: number) => number; Y: (mm: number) => number };

export type Model2D<P extends Part = Part> = (props: { p: P; f: Frame }) => ReactNode;

export const BODY = "#161616";

export const EDGE = "#777";

export const GLOW = "#fff4d6";

/** Screen box of a part: left, top, width, height in px. */
export const box = (p: Part, f: Frame) => ({ x: f.X(p.x), y: f.Y(p.y + p.h), w: p.w * f.S, h: p.h * f.S });
