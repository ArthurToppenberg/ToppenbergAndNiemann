// How each component looks in the 2D drawing: one function per part kind, drawn in the front view.
// The engine (index.tsx) handles the frame, order and dimensions; to change how a piece looks, or to
// draw a new kind of piece, edit or add its entry in `models` below.

import type { ReactNode } from "react";
import { BRACE_R, CHORD_R, DJ_MIXER, DJ_PLAYER, DJ_PLAYER_OFFSET, RECEIVER, SUBWOOFER, truss, type PartKind, type Point, type StagePart, type Tube } from "@app/stage";

/** Maps stage mm to SVG px: `S` px per mm, y up from the floor line at `floor`. */
export type Frame = { S: number; floor: number; X: (mm: number) => number; Y: (mm: number) => number };
type Model = (props: { p: StagePart; f: Frame }) => ReactNode;

export const STEEL = "#c9ccd1";
export const SIGNAL = "#f5c242";
const SEAM = "#5d6067";
const BODY = "#161616";
const EDGE = "#777";
const GLOW = "#fff4d6";

/** Screen box of a part: left, top, width, height in px. */
const box = (p: StagePart, f: Frame) => ({ x: f.X(p.x), y: f.Y(p.y + p.h), w: p.w * f.S, h: p.h * f.S });

/**
 * Any truss part, straight section or junction, as its tubes (@app/stage, truss.ts) seen from the front
 * and drawn to scale: the braces nearest the viewer solid, those seen through the truss faint. A chord
 * pointing at the viewer shows its open end.
 */
const Truss: Model = ({ p, f }) => {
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

/** LED bar (euro light, Stairville): dark body with a soft glow and a dashed line of lit segments. */
const LightBar: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const horizontal = w > h;
  const thickness = horizontal ? h : w;
  const segments = p.segments ?? 1;
  const len = horizontal ? w : h;
  return (
    <g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={14} fill={GLOW} opacity={0.12} />
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={9} fill={GLOW} opacity={0.2} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill={BODY} stroke={EDGE} strokeWidth={2} />
      {Array.from({ length: segments }, (_, i) => {
        const a = (len * i) / segments + 5;
        const b = (len * (i + 1)) / segments - 5;
        return [-thickness * 0.2, thickness * 0.2].map((o) =>
          horizontal ? (
            <line key={`${i}${o}`} x1={x + a} y1={y + h / 2 + o} x2={x + b} y2={y + h / 2 + o} stroke="#f4f1ea" strokeWidth={thickness * 0.3} strokeDasharray="5 4" strokeLinecap="round" />
          ) : (
            <line key={`${i}${o}`} x1={x + w / 2 + o} y1={y + h - a} x2={x + w / 2 + o} y2={y + h - b} stroke="#f4f1ea" strokeWidth={thickness * 0.3} strokeDasharray="5 4" strokeLinecap="round" />
          ),
        );
      })}
    </g>
  );
};

/** Moving head hanging upside down: clamp on the beam, yoke arms, head between them. */
const MovingHead: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const cx = x + w / 2;
  const arm = w * 0.14;
  const headY = y + h * 0.5;
  return (
    <g stroke={EDGE} strokeWidth={2}>
      <rect x={cx - w * 0.3} y={y} width={w * 0.6} height={h * 0.1} fill="#2a2a2a" />
      <rect x={cx - w * 0.22} y={y + h * 0.1} width={w * 0.44} height={h * 0.14} fill={BODY} />
      <rect x={x} y={y + h * 0.24} width={arm} height={h * 0.5} rx={3} fill={BODY} />
      <rect x={x + w - arm} y={y + h * 0.24} width={arm} height={h * 0.5} rx={3} fill={BODY} />
      <circle cx={cx} cy={headY} r={w * 0.34} fill="#1d1d1d" />
      <circle cx={cx} cy={headY + w * 0.1} r={w * 0.2} fill={GLOW} opacity={0.9} />
    </g>
  );
};

/** Flat LED par: a bracket around a slim round housing, its lens glowing in RGB. */
const LedPar: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const cx = x + w / 2;
  const r = w * 0.4;
  const cy = y + h - r - h * 0.04;
  return (
    <g stroke={EDGE} strokeWidth={2}>
      <path d={`M ${x + w * 0.04} ${cy} V ${y + h * 0.08} H ${x + w * 0.96} V ${cy}`} fill="none" strokeWidth={3} />
      <rect x={cx - w * 0.12} y={y} width={w * 0.24} height={h * 0.08} fill="#2a2a2a" />
      <circle cx={cx} cy={cy} r={r} fill={BODY} />
      <circle cx={cx} cy={cy} r={r * 0.72} fill="#1f1f1f" />
      {[
        ["#ff5a5a", -0.32, -0.18],
        ["#5aff8a", 0.32, -0.18],
        ["#5a8cff", 0, 0.34],
      ].map(([c, dx, dy]) => (
        <circle key={c as string} cx={cx + r * (dx as number)} cy={cy + r * (dy as number)} r={r * 0.24} fill={c as string} stroke="none" opacity={0.9} />
      ))}
    </g>
  );
};

/** Smoke machine standing on the floor, nozzle towards the viewer, with a little haze. */
const SmokeMachine: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const cx = x + w / 2;
  return (
    <g>
      {[0.5, 0.8, 1.1].map((k, i) => (
        <circle key={k} cx={cx + w * (i - 1) * 0.35} cy={y - h * k * 0.6} r={w * (0.18 + i * 0.07)} fill="#d8d8d8" opacity={0.08 + 0.04 * (2 - i)} />
      ))}
      <rect x={x} y={y + h * 0.1} width={w} height={h * 0.82} rx={4} fill={BODY} stroke={EDGE} strokeWidth={2} />
      <path d={`M ${x + w * 0.15} ${y + h * 0.1} V ${y} H ${x + w * 0.85} V ${y + h * 0.1}`} fill="none" stroke={EDGE} strokeWidth={3} />
      <circle cx={cx} cy={y + h * 0.5} r={w * 0.16} fill="#0c0c0c" stroke="#999" strokeWidth={2} />
      <circle cx={cx} cy={y + h * 0.5} r={w * 0.06} fill="#444" />
      {[0.15, 0.85].map((k) => (
        <rect key={k} x={x + w * k - w * 0.06} y={y + h * 0.92} width={w * 0.12} height={h * 0.08} fill="#2a2a2a" />
      ))}
    </g>
  );
};

/** Active speaker cabinet: horn at the top, woofer below, behind a dark grille. */
const Speaker: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const cx = x + w / 2;
  const r = w * 0.38;
  return (
    <g stroke={EDGE} strokeWidth={2}>
      <rect x={x} y={y} width={w} height={h} rx={w * 0.08} fill={BODY} />
      <rect x={x + w * 0.06} y={y + h * 0.05} width={w * 0.88} height={h * 0.9} rx={w * 0.05} fill="#1c1c1c" strokeWidth={1.5} />
      <path d={`M ${cx - w * 0.3} ${y + h * 0.12} H ${cx + w * 0.3} L ${cx + w * 0.12} ${y + h * 0.3} H ${cx - w * 0.12} Z`} fill="#0e0e0e" />
      <circle cx={cx} cy={y + h * 0.62} r={r} fill="#0e0e0e" />
      <circle cx={cx} cy={y + h * 0.62} r={r * 0.32} fill="#262626" />
      <rect x={cx - w * 0.06} y={y + h * 0.9} width={w * 0.12} height={h * 0.025} fill={SIGNAL} stroke="none" opacity={0.85} />
    </g>
  );
};

/** Cubo 18 hybrid subwoofer: a plain box, closed above and open below, with the driver seen inside the mouth. */
const Subwoofer: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const mx = x + SUBWOOFER.wall * f.S;
  const mw = w - 2 * SUBWOOFER.wall * f.S;
  const my = y + h - SUBWOOFER.mouthTop * f.S;
  const mh = (SUBWOOFER.mouthTop - SUBWOOFER.mouthBottom) * f.S;
  const cx = x + w / 2;
  const cy = my + mh * 0.58;
  return (
    <g stroke={EDGE} strokeWidth={2}>
      <rect x={x} y={y} width={w} height={h} rx={w * 0.01} fill={BODY} />
      <rect x={mx} y={my} width={mw} height={mh} fill="#0a0a0a" strokeWidth={1.5} />
      <ellipse cx={cx} cy={cy} rx={mw * 0.3} ry={mh * 0.4} fill="#141414" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={mh * 0.17} fill="#262626" strokeWidth={1.5} />
    </g>
  );
};

const TOP_THICK = 45; // mm

/** DJ table with two CDJ-3000 players and a DJM-A9 mixer on top, seen from behind the gear. */
const Table: Model = ({ p, f }) => {
  const x = f.X(p.x);
  const w = p.w * f.S;
  const top = f.Y(p.y + p.h);
  const slab = TOP_THICK * f.S;
  const leg = 40 * f.S;
  const inset = 60 * f.S;
  const bottom = f.Y(p.y);
  const middle = p.x + p.w / 2;
  /** A rectangle from x0 to x1 mm across, from y0 to y1 mm above the table top. */
  const gear = (x0: number, x1: number, y0: number, y1: number, fill: string) => (
    <rect x={f.X(x0)} y={top - y1 * f.S} width={(x1 - x0) * f.S} height={(y1 - y0) * f.S} fill={fill} stroke={EDGE} strokeWidth={1} />
  );
  return (
    <g>
      {[x + inset, x + w - inset - leg].map((lx) => (
        <rect key={lx} x={lx} y={top + slab} width={leg} height={bottom - top - slab} fill="#3a3a3a" stroke={EDGE} strokeWidth={1.5} />
      ))}
      <rect x={x} y={top} width={w} height={slab} fill="#2a2a2a" stroke="#888" strokeWidth={2} />
      {[-1, 1].map((side) => {
        const left = middle + side * DJ_PLAYER_OFFSET - DJ_PLAYER.w / 2;
        return (
          <g key={side}>
            {gear(left, left + DJ_PLAYER.w, 0, 88, BODY)}
            {/* The raised screen at the back. */}
            {gear(left + 49, left + 280, 88, DJ_PLAYER.h, BODY)}
          </g>
        );
      })}
      {/* The mixer's knobs, then its body in front of their feet. */}
      {[-96, -49, -6, 37, 80, 177].map((dx) => (
        <g key={dx}>{gear(middle + dx - 10, middle + dx + 10, 87.5, DJ_MIXER.h, "#6d7178")}</g>
      ))}
      {gear(middle - DJ_MIXER.w / 2, middle + DJ_MIXER.w / 2, 0, 87.5, "#1f1f1f")}
    </g>
  );
};

/**
 * Every part kind's drawing and its layer: lower layers are drawn first. The table stands behind
 * the truss; lights and sound sit in front of it.
 */
export const models: Record<PartKind, { draw: Model; layer: number }> = {
  table: { draw: Table, layer: 0 },
  straight: { draw: Truss, layer: 1 },
  corner: { draw: Truss, layer: 1 },
  tee: { draw: Truss, layer: 1 },
  cross: { draw: Truss, layer: 1 },
  speaker: { draw: Speaker, layer: 2 },
  subwoofer: { draw: Subwoofer, layer: 2 },
  smoke: { draw: SmokeMachine, layer: 2 },
  euro: { draw: LightBar, layer: 3 },
  stairville: { draw: LightBar, layer: 3 },
  moving: { draw: MovingHead, layer: 3 },
  par: { draw: LedPar, layer: 3 },
};
