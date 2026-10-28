"use client";

import { getDictionary } from "../lib/dictionary";
import { metres, type Lang } from "../lib/i18n";
import { createContext, useContext, useId } from "react";
import { CORNER_LEG, PROFILE, type StageModel, type StagePart } from "../lib/stage-model";

const VIEW_W = 1600;
const VIEW_H = 1000;
const FLOOR = 870;

const STEEL = "#c9ccd1";
const PLATE = "#8d9096";
const SIGNAL = "#f5c242";

/** Maps stage mm to SVG px for the model being drawn. */
type Frame = { S: number; floor: number; X: (mm: number) => number; Y: (mm: number) => number };
const FrameContext = createContext<Frame | null>(null);
function useFrame() {
  const f = useContext(FrameContext);
  if (!f) throw new Error("Stage parts must be drawn inside <StageDiagram>");
  return f;
}

const LED_STOPS = ["#ffffff", "#f4f1ea"];
const LIGHT_BODY = "#161616";
const LIGHT_GLOW = "#fff4d6";

const isLight = (p: StagePart) => p.kind === "euro" || p.kind === "stairville" || p.kind === "moving";
// Truss first, lights on top.
// The table stands inside the U, so it is drawn behind the truss and lights.
const layer = (p: StagePart) => (p.kind === "table" ? 0 : isLight(p) ? 2 : 1);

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

function Straight({ p }: { p: StagePart }) {
  const { X, Y, S, floor } = useFrame();
  const x = X(p.x);
  const y = Y(p.y + p.h);
  const w = p.w * S;
  const h = p.h * S;
  const horizontal = p.w > p.h;
  return (
    <g fill="none" stroke={STEEL} strokeLinecap="round">
      {horizontal ? (
        <>
          <line x1={x} y1={y} x2={x + w} y2={y} strokeWidth={5} />
          <line x1={x} y1={y + h} x2={x + w} y2={y + h} strokeWidth={5} />
          <polyline points={zigzag(x, x + w, y, y + h, true, PROFILE * S)} strokeWidth={2.5} />
          <rect x={x - 3} y={y - 3} width={6} height={h + 6} fill={PLATE} stroke="none" />
          <rect x={x + w - 3} y={y - 3} width={6} height={h + 6} fill={PLATE} stroke="none" />
        </>
      ) : (
        <>
          <line x1={x} y1={y} x2={x} y2={y + h} strokeWidth={5} />
          <line x1={x + w} y1={y} x2={x + w} y2={y + h} strokeWidth={5} />
          <polyline points={zigzag(y, y + h, x, x + w, false, PROFILE * S)} strokeWidth={2.5} />
          <rect x={x - 3} y={y - 3} width={w + 6} height={6} fill={PLATE} stroke="none" />
          <rect x={x - 3} y={y + h - 3} width={w + 6} height={6} fill={PLATE} stroke="none" />
        </>
      )}
    </g>
  );
}

/** T junction seen from the front: the stem points into the page, so it shows end-on. */
function Tee({ p }: { p: StagePart }) {
  const { X, Y, S } = useFrame();
  const x = X(p.x);
  const y = Y(p.y + p.h);
  const w = p.w * S;
  const h = p.h * S;
  const cx = x + w / 2;
  const half = h / 2;
  return (
    <g fill="none" stroke={STEEL} strokeLinecap="round">
      <line x1={x} y1={y} x2={x + w} y2={y} strokeWidth={5} />
      <line x1={x} y1={y + h} x2={x + w} y2={y + h} strokeWidth={5} />
      <polyline points={zigzag(x, x + w, y, y + h, true, PROFILE * S)} strokeWidth={2.5} />
      <rect x={cx - half} y={y} width={h} height={h} strokeWidth={3} />
      <line x1={cx - half} y1={y} x2={cx + half} y2={y + h} strokeWidth={2.5} />
      <line x1={cx - half} y1={y + h} x2={cx + half} y2={y} strokeWidth={2.5} />
      <rect x={x - 3} y={y - 3} width={6} height={h + 6} fill={PLATE} stroke="none" />
      <rect x={x + w - 3} y={y - 3} width={6} height={h + 6} fill={PLATE} stroke="none" />
    </g>
  );
}

/** Local corner coordinates: u from the outer side edge, v up from the floor. */
function cornerPoint({ X, Y }: Frame, p: StagePart, u: number, v: number): [number, number] {
  const mm = p.mirror ? p.x + CORNER_LEG - u : p.x + u;
  return [X(mm), Y(p.y + (p.flip ? CORNER_LEG - v : v))];
}

function Corner({ p }: { p: StagePart }) {
  const f = useFrame();
  const seg = (u1: number, v1: number, u2: number, v2: number, w = 5) => {
    const [x1, y1] = cornerPoint(f, p, u1, v1);
    const [x2, y2] = cornerPoint(f, p, u2, v2);
    return <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={w} />;
  };
  const plate = (u1: number, v1: number, u2: number, v2: number) => {
    const [x1, y1] = cornerPoint(f, p, u1, v1);
    const [x2, y2] = cornerPoint(f, p, u2, v2);
    return (
      <rect
        x={Math.min(x1, x2) - 3}
        y={Math.min(y1, y2) - 3}
        width={Math.abs(x2 - x1) + 6}
        height={Math.abs(y2 - y1) + 6}
        fill={PLATE}
        stroke="none"
      />
    );
  };
  return (
    <g fill="none" stroke={STEEL} strokeLinecap="round">
      {seg(0, 0, CORNER_LEG, 0)}
      {seg(0, 0, 0, CORNER_LEG)}
      {seg(PROFILE, PROFILE, CORNER_LEG, PROFILE)}
      {seg(PROFILE, PROFILE, PROFILE, CORNER_LEG)}
      {seg(PROFILE, 0, PROFILE, PROFILE, 3)}
      {seg(0, PROFILE, PROFILE, PROFILE, 3)}
      {seg(0, 0, PROFILE, PROFILE, 2.5)}
      {seg(0, PROFILE, PROFILE, 0, 2.5)}
      {seg(PROFILE, 0, CORNER_LEG, PROFILE, 2.5)}
      {seg(0, PROFILE, PROFILE, CORNER_LEG, 2.5)}
      {plate(CORNER_LEG, 0, CORNER_LEG, PROFILE)}
      {plate(0, CORNER_LEG, PROFILE, CORNER_LEG)}
    </g>
  );
}

function Light({ p, uid }: { p: StagePart; uid: string }) {
  const { X, Y, S, floor } = useFrame();
  const x = X(p.x);
  const y = Y(p.y + p.h);
  const w = p.w * S;
  const h = p.h * S;
  const horizontal = p.w > p.h;
  const gid = `${uid}-g-${p.id}`;
  const g = horizontal
    ? { x1: x, y1: 0, x2: x + w, y2: 0 }
    : { x1: 0, y1: y + h, x2: 0, y2: y };
  const thickness = horizontal ? h : w;
  const offsets = [-thickness * 0.2, thickness * 0.2];
  const segments = p.segments ?? 1;
  const len = horizontal ? w : h;
  return (
    <g>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" {...g}>
          {LED_STOPS.map((c, i) => (
            <stop key={c} offset={i / (LED_STOPS.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      {/* Cheap glow: stacked translucent rects instead of a blur filter. */}
      <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={14} fill={LIGHT_GLOW} opacity={0.12} />
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={9} fill={LIGHT_GLOW} opacity={0.2} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill={LIGHT_BODY} stroke="#777" strokeWidth={2} />
      {Array.from({ length: segments }, (_, i) => {
        // Deterministic per-segment timing so server and client markup match.
        const n = [...p.id].reduce((a, c) => a + c.charCodeAt(0), 0) + i * 17;
        const style = {
          animationDuration: `${1.1 + ((n * 7) % 13) / 10}s`,
          animationDelay: `-${((n * 5) % 20) / 10}s`,
        };
        const a = (len * i) / segments + 5;
        const b = (len * (i + 1)) / segments - 5;
        return (
          <g key={i} className="segment-flicker" style={style}>
            {offsets.map((o) =>
              horizontal ? (
                <line key={o} x1={x + a} y1={y + h / 2 + o} x2={x + b} y2={y + h / 2 + o} stroke={`url(#${gid})`} strokeWidth={thickness * 0.3} strokeDasharray="5 4" strokeLinecap="round" />
              ) : (
                <line key={o} x1={x + w / 2 + o} y1={y + h - a} x2={x + w / 2 + o} y2={y + h - b} stroke={`url(#${gid})`} strokeWidth={thickness * 0.3} strokeDasharray="5 4" strokeLinecap="round" />
              ),
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Moving head hanging upside down: clamp on the beam, yoke arms, head between them. */
function MovingHead({ p }: { p: StagePart }) {
  const { X, Y, S } = useFrame();
  const x = X(p.x);
  const y = Y(p.y + p.h);
  const w = p.w * S;
  const h = p.h * S;
  const cx = x + w / 2;
  const arm = w * 0.14;
  const headY = y + h * 0.5;
  return (
    <g stroke="#777" strokeWidth={2}>
      <rect x={cx - w * 0.3} y={y} width={w * 0.6} height={h * 0.1} fill="#2a2a2a" />
      <rect x={cx - w * 0.22} y={y + h * 0.1} width={w * 0.44} height={h * 0.14} fill={LIGHT_BODY} />
      <rect x={x} y={y + h * 0.24} width={arm} height={h * 0.5} rx={3} fill={LIGHT_BODY} />
      <rect x={x + w - arm} y={y + h * 0.24} width={arm} height={h * 0.5} rx={3} fill={LIGHT_BODY} />
      <circle cx={cx} cy={headY} r={w * 0.34} fill="#1d1d1d" />
      <circle cx={cx} cy={headY + w * 0.1} r={w * 0.2} fill={LIGHT_GLOW} opacity={0.9} />
    </g>
  );
}

const TABLE_GEAR = 130; // mm of equipment drawn above the table top
const TOP_THICK = 45; // mm

function Table({ p }: { p: StagePart }) {
  const { X, Y, S, floor } = useFrame();
  const x = X(p.x);
  const w = p.w * S;
  const top = Y(p.h);
  const slab = TOP_THICK * S;
  const leg = 40 * S;
  const gear = TABLE_GEAR * S;
  const inset = 60 * S;
  return (
    <g>
      {[x + inset, x + w - inset - leg].map((lx) => (
        <rect key={lx} x={lx} y={top + slab} width={leg} height={floor - top - slab} fill="#3a3a3a" stroke="#777" strokeWidth={1.5} />
      ))}
      <rect x={x} y={top} width={w} height={slab} fill="#2a2a2a" stroke="#888" strokeWidth={2} />
      {/* Decks and mixer */}
      <rect x={x + w * 0.1} y={top - gear} width={w * 0.24} height={gear} fill="#161616" stroke="#777" strokeWidth={2} />
      <rect x={x + w * 0.66} y={top - gear} width={w * 0.24} height={gear} fill="#161616" stroke="#777" strokeWidth={2} />
      <rect x={x + w * 0.38} y={top - gear * 0.9} width={w * 0.24} height={gear * 0.9} fill="#1f1f1f" stroke="#777" strokeWidth={2} />
      {[0.22, 0.78].map((f) => (
        <circle key={f} cx={x + w * f} cy={top - gear / 2} r={gear * 0.33} fill="#0c0c0c" stroke="#555" strokeWidth={2} />
      ))}
      <rect x={x + w * 0.45} y={top - gear * 0.62} width={w * 0.1} height={gear * 0.2} fill={SIGNAL} opacity={0.85} />
    </g>
  );
}

function hitShape(p: StagePart, { X, Y, S }: Frame) {
  if (p.kind === "table") {
    const top = Y(p.h);
    const pad = (TABLE_GEAR + TOP_THICK) * S;
    return { rect: { x: X(p.x), y: top - TABLE_GEAR * S, width: p.w * S, height: pad } };
  }
  if (p.kind === "corner") {
    const pts = [[0, 0], [CORNER_LEG, 0], [CORNER_LEG, PROFILE], [PROFILE, PROFILE], [PROFILE, CORNER_LEG], [0, CORNER_LEG]]
      .map(([u, v]) => cornerPoint({ X, Y, S, floor: 0 }, p, u, v).join(","))
      .join(" ");
    return { polygon: pts };
  }
  return { rect: { x: X(p.x), y: Y(p.y + p.h), width: p.w * S, height: p.h * S } };
}

export function StageDiagram({
  model,
  lang,
  active = null,
  onHover,
  onSelect,
}: {
  model: StageModel;
  lang: Lang;
  /** Id of the highlighted part. */
  active?: string | null;
  /** Present only in the interactive version. */
  onHover?: (id: string | null) => void;
  onSelect?: (id: string) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const S = Math.min(1260 / model.width, 756 / model.height);
  const OX = (VIEW_W - model.width * S) / 2;
  const frame: Frame = { S, floor: FLOOR, X: (mm) => OX + mm * S, Y: (mm) => FLOOR - mm * S };
  const { X, Y } = frame;
  const drawOrder = [...model.parts].sort((a, b) => layer(a) - layer(b));
  const interactive = !!onHover;
  const dim = (label: string, x1: number, y1: number, x2: number, y2: number, tx: number, ty: number, rotate = 0) => (
    <g stroke="#8a7a4a" strokeWidth={2} fill="none">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1 + (y1 === y2 ? 0 : -8)} y1={y1 + (y1 === y2 ? -8 : 0)} x2={x1 + (y1 === y2 ? 0 : 8)} y2={y1 + (y1 === y2 ? 8 : 0)} />
      <line x1={x2 + (y1 === y2 ? 0 : -8)} y1={y2 + (y1 === y2 ? -8 : 0)} x2={x2 + (y1 === y2 ? 0 : 8)} y2={y2 + (y1 === y2 ? 8 : 0)} />
      <text x={tx} y={ty} textAnchor="middle" fill="#b9a76a" stroke="none" fontSize={20} fontFamily="sans-serif" transform={rotate ? `rotate(${rotate} ${tx} ${ty})` : undefined}>
        {label}
      </text>
    </g>
  );

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="block h-full w-full"
      role="img"
      aria-label={getDictionary(lang).gear.diagramLabel(model.name[lang])}
    >
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="55%" r="60%">
          <stop offset="0" stopColor="#3a2b0a" />
          <stop offset="0.6" stopColor="#140f05" />
          <stop offset="1" stopColor="#080705" />
        </radialGradient>
      </defs>
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-bg)`} />
      <line x1={120} y1={FLOOR} x2={1480} y2={FLOOR} stroke="#3a2f12" strokeWidth={2} />

      <FrameContext.Provider value={frame}>
      {drawOrder.map((p) => {
        const isActive = active === p.id;
        const shape = hitShape(p, frame);
        return (
          <g
            key={p.id}
            opacity={active && !isActive ? 0.4 : 1}
            style={{ transition: "opacity 120ms" }}
            {...(interactive && {
              tabIndex: 0,
              role: "button",
              "aria-label": `${p.name[lang]}: ${p.detail[lang]}`,
              // Mouse only: touch has no real hover and would pin the highlight.
              onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && onHover?.(p.id),
              onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && onHover?.(null),
              onFocus: () => onHover?.(p.id),
              onBlur: () => onHover?.(null),
              onClick: () => onSelect?.(p.id),
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect?.(p.id);
                }
              },
              style: { cursor: "pointer", outline: "none", transition: "opacity 120ms" },
            })}
          >
            {p.kind === "straight" && <Straight p={p} />}
            {p.kind === "corner" && <Corner p={p} />}
            {p.kind === "tee" && <Tee p={p} />}
            {p.kind === "moving" && <MovingHead p={p} />}
            {p.kind === "table" && <Table p={p} />}
            {(p.kind === "euro" || p.kind === "stairville") && <Light p={p} uid={uid} />}
            {"polygon" in shape ? (
              <polygon points={shape.polygon} fill={isActive ? SIGNAL : "transparent"} fillOpacity={0.2} stroke={isActive ? SIGNAL : "none"} strokeWidth={2.5} />
            ) : (
              <rect {...shape.rect} fill={isActive ? SIGNAL : "transparent"} fillOpacity={0.2} stroke={isActive ? SIGNAL : "none"} strokeWidth={2.5} />
            )}
          </g>
        );
      })}
      </FrameContext.Provider>

      {dim(metres(lang, model.width), X(0), FLOOR + 40, X(model.width), FLOOR + 40, (X(0) + X(model.width)) / 2, FLOOR + 28)}
      {dim(metres(lang, model.height), X(model.width) + 50, Y(0), X(model.width) + 50, Y(model.height), X(model.width) + 34, (Y(0) + Y(model.height)) / 2, -90)}

      <rect x={56} y={928} width={318} height={32} fill={SIGNAL} />
      <text x={215} y={949} textAnchor="middle" fontFamily="sans-serif" fontWeight={700} fontSize={15} letterSpacing={2.5} fill="#111">
        TOPPENBERG &amp; NIEMANN
      </text>
    </svg>
  );
}
