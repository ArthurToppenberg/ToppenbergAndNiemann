// How truss looks in the 2D drawing, seen from the front.

import type { Model2D } from "@app/render/2d";
import type { TrussPart } from "./model";
import { BRACE_R, CHORD_R, RECEIVER, truss, type Point, type Tube } from "./truss";

export const STEEL = "#c9ccd1";

const SEAM = "#5d6067";

/**
 * Any truss part, straight section or junction, as its tubes (truss.ts) seen from the front
 * and drawn to scale: the braces nearest the viewer solid, those seen through the truss faint. A chord
 * pointing at the viewer shows its open end.
 */
export const Truss: Model2D<TrussPart> = ({ p, f }) => {
  const t = truss(p);
  const chord = Math.max(2 * CHORD_R * f.S, 2);
  const brace = Math.max(2 * BRACE_R * f.S, 1.2);
  const depth = ({ from, to }: Tube) => (from[2] + to[2]) / 2;
  const nearest = Math.max(...t.braces.map(depth));
  const endOn = ({ from, to }: Tube) => Math.hypot(to[0] - from[0], to[1] - from[1]) < 1;
  const line = ({ from, to }: Tube, width: number, key: number, stroke = STEEL) => (
    <line key={key} x1={f.X(from[0])} y1={f.Y(from[1])} x2={f.X(to[0])} y2={f.Y(to[1])} stroke={stroke} strokeWidth={width} />
  );
  const dot = ([x, y]: Point, r: number, fill: string, key: number) => <circle key={key} cx={f.X(x)} cy={f.Y(y)} r={r} fill={fill} />;
  const far = t.braces.filter((b) => depth(b) < nearest - 1 && !endOn(b));
  const near = t.braces.filter((b) => depth(b) >= nearest - 1 && !endOn(b));
  // The seams where a receiver is welded on and where its outer band ends, across each chord seen side-on.
  const seams = t.ends
    .filter(({ out }) => Math.abs(out[2]) < 0.5)
    .flatMap(({ at, out }) =>
      [12, RECEIVER - 2].map((inwards): Tube => {
        const [x, y, z] = [at[0] - out[0] * inwards, at[1] - out[1] * inwards, at[2]];
        return { from: [x + out[1] * CHORD_R, y - out[0] * CHORD_R, z], to: [x - out[1] * CHORD_R, y + out[0] * CHORD_R, z] };
      }),
    );
  return (
    <g>
      <g opacity={0.35} strokeLinecap="round">
        {far.map((b, i) => line(b, brace, i))}
      </g>
      <g strokeLinecap="round">{near.map((b, i) => line(b, brace, i))}</g>
      <g>{t.chords.filter((c) => !endOn(c)).map((c, i) => line(c, chord, i))}</g>
      <g>{t.bends.map((b, i) => dot(b, chord / 2, STEEL, i))}</g>
      <g>{seams.map((s, i) => line(s, 1, i, SEAM))}</g>
      <g>{t.chords.filter(endOn).map((c, i) => dot(c.from, chord / 2, STEEL, i))}</g>
      <g>{t.chords.filter(endOn).map((c, i) => dot(c.from, chord * 0.32, SEAM, i))}</g>
    </g>
  );
};
