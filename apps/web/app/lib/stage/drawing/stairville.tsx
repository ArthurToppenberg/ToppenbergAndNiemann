// The Stairville's look in the 2D drawing, in the front view.

import { STAIRVILLE, type LightPart } from "@app/fixtures";
import { BODY, EDGE, GLOW, box, type Model2D } from "./frame";

/** Stairville LED bar: the body, a knob at each end and its three rows of LEDs. */
export const Stairville: Model2D<LightPart> = ({ p, f }) => {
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
