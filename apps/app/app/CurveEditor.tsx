"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { LucideIcon } from "lucide-react";

/** A point of a curve: `x` is how far into the duration (0 to 1), `y` the intensity (0 to 1). */
export type CurvePoint = { x: number; y: number };

/** The curve of an emitter: always three points. The first is where it starts when the volume hits the emitter (at the start of the duration), the second is where it goes to and stays while the volume is in contact, and the third is the end of the duration, reached once the volume lets go. */
export type Curve = [CurvePoint, CurvePoint, CurvePoint];

/** The drawing is W by H, with PAD round it so the points on the edges aren't cut off. */
const W = 320;
const H = 164;
const PAD = 14;
/** The room over the curve for its title. */
const PAD_TOP = 28;
/** The room under the curve for the time scale. */
const PAD_BOTTOM = 28;
/** A point is a round handle on the curve, grabbed to move it, with its icon in it. */
const BADGE = 11;
const ICON = 14;
/** How many straight pieces a smooth stretch between two points is drawn with. */
const STEPS = 32;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const px = (x: number) => PAD + x * (W - 2 * PAD);
const py = (y: number) => PAD_TOP + (1 - y) * (H - PAD_TOP - PAD_BOTTOM);

/** The smooth stretch from one point to the next: it leaves the first level and arrives at the second level, flat at both ends. */
function stretch(a: CurvePoint, b: CurvePoint): CurvePoint[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t * t * (3 - 2 * t) };
  });
}

/**
 * A curve drawn over its duration (left to right, with a scale in seconds under it) and intensity (bottom 0, top 1): three points joined by smooth stretches,
 * each point a round handle with its icon in it and its explanation (`tips`) as a tooltip. The first point is always at the start and the last at the end; they only move up and down.
 * The middle one moves anywhere.
 */
export function CurveEditor({ value, title, duration, color, label, icons, tips, onChange }: { value: Curve; /** What the graph is, written in its top left corner. */ title: string; /** The duration in seconds, which the scale under the curve counts. */ duration: number; color: string; label: string; icons: [LucideIcon, LucideIcon, LucideIcon]; tips: [string, string, string]; onChange: (value: Curve) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const dragged = useRef<number | null>(null);
  /** The point being dragged, for the readout of what it is set to. */
  const [grabbed, setGrabbed] = useState<number | null>(null);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  /** Where the pointer is on the curve, in its own 0 to 1. */
  const at = (e: ReactPointerEvent): CurvePoint => {
    const rect = svg.current!.getBoundingClientRect();
    return {
      x: clamp((((e.clientX - rect.left) / rect.width) * W - PAD) / (W - 2 * PAD)),
      y: clamp(1 - (((e.clientY - rect.top) / rect.height) * H - PAD_TOP) / (H - PAD_TOP - PAD_BOTTOM)),
    };
  };
  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const handle = (e.target as Element).closest<SVGElement>("[data-point]");
    if (!handle) return;
    dragged.current = Number(handle.dataset.point);
    setGrabbed(dragged.current);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    const i = dragged.current;
    if (i === null) return;
    const p = at(e);
    const next = latest.current.map((q, j) => (j === i ? { x: i === 0 ? 0 : i === 2 ? 1 : p.x, y: p.y } : q)) as Curve;
    latest.current = next;
    onChange(next);
  };
  const up = () => {
    dragged.current = null;
    setGrabbed(null);
  };
  const line = [...stretch(value[0], value[1]), ...stretch(value[1], value[2])].map((p) => `${px(p.x)},${py(p.y)}`).join(" ");
  return (
    <svg
      ref={svg}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${W} ${H}`}
      className="block w-80 max-w-full touch-none rounded-md border bg-background select-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <text aria-hidden x={PAD} y={16} fontSize={11} fontWeight="bold" fill="currentColor">
        {title}
      </text>
      {/* While a point is dragged: the time and intensity it is set to. */}
      {grabbed !== null && (
        <text aria-hidden x={W - PAD} y={16} textAnchor="end" fontSize={11} fill="currentColor" className="tabular-nums">
          {`${+(value[grabbed].x * duration).toFixed(2)}s · ${+value[grabbed].y.toFixed(2)}`}
        </text>
      )}
      {/* The grid: quarters of the duration, and of the intensity. */}
      <g aria-hidden stroke="currentColor" strokeOpacity={0.15}>
        {[0, 0.25, 0.5, 0.75, 1].map((n) => (
          <g key={n}>
            <line x1={px(n)} x2={px(n)} y1={py(0)} y2={py(1)} />
            <line x1={px(0)} x2={px(1)} y1={py(n)} y2={py(n)} />
          </g>
        ))}
      </g>
      {/* The time scale: quarters of the duration, in seconds. */}
      <g aria-hidden fontSize={10} fill="currentColor" fillOpacity={0.7}>
        {[0, 0.25, 0.5, 0.75, 1].map((n) => (
          <text key={n} x={px(n)} y={H - 8} textAnchor={n === 0 ? "start" : n === 1 ? "end" : "middle"}>
            {`${+(n * duration).toFixed(2)}s`}
          </text>
        ))}
      </g>
      <polygon aria-hidden points={`${px(value[0].x)},${py(0)} ${line} ${px(value[2].x)},${py(0)}`} fill={color} fillOpacity={0.2} />
      <polyline aria-hidden points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {value.map((p, i) => {
        const Icon = icons[i];
        const x = px(p.x);
        const y = py(p.y);
        return (
          <g key={i} data-point={i} className="cursor-grab">
            <title>{tips[i]}</title>
            <circle cx={x} cy={y} r={BADGE} fill="white" stroke={color} strokeWidth={2} />
            <Icon aria-hidden x={x - ICON / 2} y={y - ICON / 2} size={ICON} color="#111" className="pointer-events-none" />
          </g>
        );
      })}
    </svg>
  );
}
