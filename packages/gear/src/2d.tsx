// How the gear looks in the 2D drawing, one function per part kind, drawn in the front view.

import { BODY, EDGE, box, type Model2D } from "@app/render/2d";
import { DJ_MIXER, DJ_PLAYER, DJ_PLAYER_OFFSET, SUBWOOFER } from "./index";

const SIGNAL = "#f5c242";

/** Smoke machine standing on the floor, nozzle towards the viewer, with a little haze. */
export const SmokeMachine: Model2D = ({ p, f }) => {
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
export const Speaker: Model2D = ({ p, f }) => {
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
export const Subwoofer: Model2D = ({ p, f }) => {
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

const TOP_THICK = 45;

 // mm

/** DJ table with two CDJ-3000 players and a DJM-A9 mixer on top, seen from behind the gear. */
export const Table: Model2D = ({ p, f }) => {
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
