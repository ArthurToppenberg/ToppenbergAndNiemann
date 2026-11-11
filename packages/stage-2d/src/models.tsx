// How each component looks in the 2D drawing: one function per part kind, drawn in the front view.
// The engine (index.tsx) handles the frame, order and dimensions; to change how a piece looks, or to
// draw a new kind of piece, edit or add its entry in `models` below.

import type { ReactNode } from "react";
import { CORNER_LEG, PROFILE, SUBWOOFER, type PartKind, type StagePart } from "@app/stage";

/** Maps stage mm to SVG px: `S` px per mm, y up from the floor line at `floor`. */
export type Frame = { S: number; floor: number; X: (mm: number) => number; Y: (mm: number) => number };
type Model = (props: { p: StagePart; f: Frame }) => ReactNode;

export const STEEL = "#c9ccd1";
export const SIGNAL = "#f5c242";
const BODY = "#161616";
const EDGE = "#777";
const GLOW = "#fff4d6";

/** Screen box of a part: left, top, width, height in px. */
const box = (p: StagePart, f: Frame) => ({ x: f.X(p.x), y: f.Y(p.y + p.h), w: p.w * f.S, h: p.h * f.S });

/** Zigzag braces between two chords, as an SVG points string. */
function zigzag(from: number, to: number, a: number, b: number, horizontal: boolean, pitch: number) {
  const n = Math.max(1, Math.round(Math.abs(to - from) / pitch));
  const step = (to - from) / n;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const along = from + step * i;
    const across = i % 2 === 0 ? a : b;
    pts.push(horizontal ? `${along},${across}` : `${across},${along}`);
  }
  return pts.join(" ");
}

/** A run of square truss in a px box: two chords and braces. */
function TrussRun({ x, y, w, h, pitch }: { x: number; y: number; w: number; h: number; pitch: number }) {
  const horizontal = w > h;
  return (
    <g fill="none" stroke={STEEL} strokeLinecap="round">
      {horizontal ? (
        <>
          <line x1={x} y1={y} x2={x + w} y2={y} strokeWidth={5} />
          <line x1={x} y1={y + h} x2={x + w} y2={y + h} strokeWidth={5} />
          <polyline points={zigzag(x, x + w, y, y + h, true, pitch)} strokeWidth={2.5} />
        </>
      ) : (
        <>
          <line x1={x} y1={y} x2={x} y2={y + h} strokeWidth={5} />
          <line x1={x + w} y1={y} x2={x + w} y2={y + h} strokeWidth={5} />
          <polyline points={zigzag(y, y + h, x, x + w, false, pitch)} strokeWidth={2.5} />
        </>
      )}
    </g>
  );
}

/** A run pointing into the page, seen end-on: its square profile, crossed. `x` is the left edge in px. */
function EndOn({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g fill="none" stroke={STEEL} strokeLinecap="round">
      <rect x={x} y={y} width={size} height={size} strokeWidth={3} />
      <line x1={x} y1={y} x2={x + size} y2={y + size} strokeWidth={2.5} />
      <line x1={x} y1={y + size} x2={x + size} y2={y} strokeWidth={2.5} />
    </g>
  );
}

/** Straight section; one running backwards ("depth") shows end-on. */
const Straight: Model = ({ p, f }) => {
  const b = box(p, f);
  if ((p.d ?? 0) > Math.max(p.w, p.h)) return <EndOn x={b.x} y={b.y} size={b.w} />;
  return <TrussRun {...b} pitch={PROFILE * f.S} />;
};

/** T junction seen from the front: the stem points into the page, so it shows end-on. */
const Tee: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  return (
    <g>
      <TrussRun x={x} y={y} w={w} h={h} pitch={PROFILE * f.S} />
      <EndOn x={x + w / 2 - h / 2} y={y} size={h} />
    </g>
  );
};

/** 4-way junction: a flat cross, one run across and one up, meeting in a box in the middle. */
const Cross: Model = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const t = PROFILE * f.S;
  const cx = x + (w - t) / 2;
  const cy = y + (h - t) / 2;
  const pitch = PROFILE * f.S;
  return (
    <g>
      <TrussRun x={x} y={cy} w={w} h={t} pitch={pitch} />
      <TrussRun x={cx} y={y} w={t} h={(h - t) / 2} pitch={pitch} />
      <TrussRun x={cx} y={cy + t} w={t} h={(h - t) / 2} pitch={pitch} />
      <rect x={cx} y={cy} width={t} height={t} fill="none" stroke={STEEL} strokeWidth={3} />
    </g>
  );
};

/** Local corner coordinates: u from the outer side edge, v up from the floor. */
function cornerPoint(f: Frame, p: StagePart, u: number, v: number): [number, number] {
  const mm = p.mirror ? p.x + CORNER_LEG - u : p.x + u;
  return [f.X(mm), f.Y(p.y + (p.flip ? CORNER_LEG - v : v))];
}

/** Mitred corner: two straight legs meeting on a 45° seam at the outer corner (matches the 3D model). */
const Corner: Model = ({ p, f }) => {
  // A depthwise corner's horizontal leg points into the page; from the front only the upright leg shows.
  if (p.depthwise) return <TrussRun {...box(p, f)} pitch={PROFILE * f.S} />;
  const seg = (u1: number, v1: number, u2: number, v2: number, w = 5, key?: string) => {
    const [x1, y1] = cornerPoint(f, p, u1, v1);
    const [x2, y2] = cornerPoint(f, p, u2, v2);
    return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={w} />;
  };
  // Zigzag on each leg between its outer chord (starting at the corner) and its inner chord
  // (starting on the seam), in the same stations as the 3D model.
  const n = Math.max(2, Math.round((CORNER_LEG - PROFILE / 2) / PROFILE));
  const along = (start: number, k: number) => start + ((CORNER_LEG - start) * k) / n;
  const braces = Array.from({ length: n }, (_, i) => {
    const [a0, a1] = i % 2 === 0 ? [0, PROFILE] : [PROFILE, 0];
    const s0 = along(a0, i);
    const s1 = along(a1, i + 1);
    return [seg(s0, a0, s1, a1, 2.5, `x${i}`), seg(a0, s0, a1, s1, 2.5, `y${i}`)];
  });
  return (
    <g fill="none" stroke={STEEL} strokeLinecap="round">
      {seg(0, 0, CORNER_LEG, 0)}
      {seg(0, 0, 0, CORNER_LEG)}
      {seg(PROFILE, PROFILE, CORNER_LEG, PROFILE)}
      {seg(PROFILE, PROFILE, PROFILE, CORNER_LEG)}
      {seg(0, 0, PROFILE, PROFILE, 3)}
      {braces}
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

const TABLE_GEAR = 130; // mm of equipment drawn above the table top
const TOP_THICK = 45; // mm

/** DJ table with two decks and a mixer on top. */
const Table: Model = ({ p, f }) => {
  const x = f.X(p.x);
  const w = p.w * f.S;
  const top = f.Y(p.y + p.h);
  const slab = TOP_THICK * f.S;
  const leg = 40 * f.S;
  const gear = TABLE_GEAR * f.S;
  const inset = 60 * f.S;
  const bottom = f.Y(p.y);
  return (
    <g>
      {[x + inset, x + w - inset - leg].map((lx) => (
        <rect key={lx} x={lx} y={top + slab} width={leg} height={bottom - top - slab} fill="#3a3a3a" stroke={EDGE} strokeWidth={1.5} />
      ))}
      <rect x={x} y={top} width={w} height={slab} fill="#2a2a2a" stroke="#888" strokeWidth={2} />
      <rect x={x + w * 0.1} y={top - gear} width={w * 0.24} height={gear} fill={BODY} stroke={EDGE} strokeWidth={2} />
      <rect x={x + w * 0.66} y={top - gear} width={w * 0.24} height={gear} fill={BODY} stroke={EDGE} strokeWidth={2} />
      <rect x={x + w * 0.38} y={top - gear * 0.9} width={w * 0.24} height={gear * 0.9} fill="#1f1f1f" stroke={EDGE} strokeWidth={2} />
      {[0.22, 0.78].map((k) => (
        <circle key={k} cx={x + w * k} cy={top - gear / 2} r={gear * 0.33} fill="#0c0c0c" stroke="#555" strokeWidth={2} />
      ))}
      <rect x={x + w * 0.45} y={top - gear * 0.62} width={w * 0.1} height={gear * 0.2} fill={SIGNAL} opacity={0.85} />
    </g>
  );
};

/**
 * Every part kind's drawing and its layer: lower layers are drawn first. The table stands behind
 * the truss; lights and sound sit in front of it.
 */
export const models: Record<PartKind, { draw: Model; layer: number }> = {
  table: { draw: Table, layer: 0 },
  straight: { draw: Straight, layer: 1 },
  corner: { draw: Corner, layer: 1 },
  tee: { draw: Tee, layer: 1 },
  cross: { draw: Cross, layer: 1 },
  speaker: { draw: Speaker, layer: 2 },
  subwoofer: { draw: Subwoofer, layer: 2 },
  smoke: { draw: SmokeMachine, layer: 2 },
  euro: { draw: LightBar, layer: 3 },
  stairville: { draw: LightBar, layer: 3 },
  moving: { draw: MovingHead, layer: 3 },
  par: { draw: LedPar, layer: 3 },
};
