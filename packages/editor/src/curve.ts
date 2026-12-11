// The curve of an emitter: its intensity over its duration. Drawn by the curve editor and played by the effect sim,
// from the same maths, so what is drawn is what the lights do. No imports, so a page can use it without three.js.

/** A point of a curve: `x` is how far into the duration (0 to 1), `y` the intensity (0 to 1). */
export type CurvePoint = { x: number; y: number };

/** The curve of an emitter: always three points. The first is where it starts when the volume hits the emitter (at the start of the duration), the second is where it goes to and stays while the volume is in contact, and the third is the end of the duration, reached once the volume lets go. */
export type Curve = [CurvePoint, CurvePoint, CurvePoint];

/** The level at `x` on the smooth stretch from `a` to `b`: it leaves the first level and arrives at the second, flat at both ends. */
export function between(a: CurvePoint, b: CurvePoint, x: number): number {
  const t = b.x === a.x ? 1 : Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
  return a.y + (b.y - a.y) * t * t * (3 - 2 * t);
}

/** The intensity of a curve at `x` (0 to 1) of its duration. Past the last point it stays at the last point's level. */
export function curveAt(curve: Curve, x: number): number {
  if (x >= curve[2].x) return curve[2].y;
  return x < curve[1].x ? between(curve[0], curve[1], x) : between(curve[1], curve[2], x);
}
