// How each light looks in the 2D drawing, in the front view.

import { BODY, EDGE, GLOW, box, type Model2D } from "@app/render/2d";
import { STAIRVILLE, type LightPart } from "./index";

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

/** Stairville LED bar: the body, a knob at each end and its three rows of LEDs. */
export const Stairville: Model2D = ({ p, f }) => {
  const { x, y, w, h } = box(p, f);
  const horizontal = w > h;
  // Its sizes are in mm; the drawing is in px.
  const { length, body, height, columns, rows, pitch, rowPitch, led } = STAIRVILLE;
  const end = (length - body) / 2;
  /** A rectangle given in mm along and across the bar, from its left (or top) end and its middle line. */
  const rect = (along: number, across: number, len: number, thick: number) =>
    horizontal
      ? { x: x + along * f.S, y: y + h / 2 + across * f.S, width: len * f.S, height: thick * f.S }
      : { x: x + w / 2 + across * f.S, y: y + along * f.S, width: thick * f.S, height: len * f.S };
  const first = (length - (columns - 1) * pitch) / 2;
  return (
    <g>
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={14} fill={GLOW} opacity={0.12} />
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={9} fill={GLOW} opacity={0.2} />
      {[0, length - end].map((along) => (
        <rect key={along} {...rect(along, -19, end, 38)} rx={2} fill="#2a2a2a" stroke={EDGE} strokeWidth={1} />
      ))}
      <rect {...rect(end, -height / 2, body, height)} rx={3} fill={BODY} stroke={EDGE} strokeWidth={2} />
      {Array.from({ length: rows }, (_, row) => {
        const across = (row - (rows - 1) / 2) * rowPitch;
        // A row of round dots: a dashed line with dashes of no length and round caps.
        const a = rect(first, across, 0, 0);
        const b = rect(first + (columns - 1) * pitch + 0.1, across, 0, 0);
        return <line key={row} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#f4f1ea" strokeWidth={led * f.S} strokeDasharray={`0 ${pitch * f.S}`} strokeLinecap="round" />;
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
