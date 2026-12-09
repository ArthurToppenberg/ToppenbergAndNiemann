// How the website's lights look in the 2D drawing, in the front view: the euro lights, the moving head and
// the flat par. The Stairville is in ./stairville.

import type { LightPart } from "@app/fixtures";
import { BODY, EDGE, GLOW, box, type Model2D } from "./frame";

/** LED bar (euro light): dark body with a soft glow and a dashed line of lit segments. */
export const LightBar: Model2D<LightPart> = ({ p, f }) => {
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
export const MovingHead: Model2D = ({ p, f }) => {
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
export const LedPar: Model2D = ({ p, f }) => {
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
