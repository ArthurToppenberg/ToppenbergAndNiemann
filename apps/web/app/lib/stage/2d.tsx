import { metres } from "@app/render";
import type { Frame } from "./drawing/frame";
import { models } from "./2d-models";
import type { StageModel } from "./model";

// 2D rendering engine: a front-view drawing of a stage model as a static SVG (no hover, no
// animation). It has no client code, so it renders on the server and works without JavaScript.
// How each piece looks lives with its package; this file frames the stage, orders and places the
// pieces, and adds the overall dimensions.

const VIEW_W = 1600;
const VIEW_H = 900;
const FLOOR = 790;

function Dimension({ label, x1, y1, x2, y2, tx, ty, rotate = 0 }: { label: string; x1: number; y1: number; x2: number; y2: number; tx: number; ty: number; rotate?: number }) {
  const flat = y1 === y2;
  const tick = (x: number, y: number) => (
    <line x1={x + (flat ? 0 : -8)} y1={y + (flat ? -8 : 0)} x2={x + (flat ? 0 : 8)} y2={y + (flat ? 8 : 0)} />
  );
  return (
    <g stroke="#8a7a4a" strokeWidth={2} fill="none">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      {tick(x1, y1)}
      {tick(x2, y2)}
      <text x={tx} y={ty} textAnchor="middle" fill="#b9a76a" stroke="none" fontSize={24} fontFamily="sans-serif" transform={rotate ? `rotate(${rotate} ${tx} ${ty})` : undefined}>
        {label}
      </text>
    </g>
  );
}

/** `id` must be unique on the page: it namespaces the SVG's gradient. */
export function StageDiagram({ model, id }: { model: StageModel; id: string }) {
  const S = Math.min(1260 / model.width, 680 / model.height);
  const OX = (VIEW_W - model.width * S) / 2;
  const f: Frame = { S, floor: FLOOR, X: (mm) => OX + mm * S, Y: (mm) => FLOOR - mm * S };
  // Parts set further back (z, mm behind the front) are drawn first and dimmed, so the rig in front covers them.
  const behind = (p: StageModel["parts"][number]) => (p.z ?? 0) > 0;
  const drawOrder = [...model.parts].sort(
    (a, b) => Number(behind(b)) - Number(behind(a)) || models[a.kind].layer - models[b.kind].layer,
  );
  const right = f.X(model.width);
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} style={{ display: "block", width: "100%", height: "100%" }} role="img" aria-label={`Tegning af ${model.name}`}>
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="55%" r="60%">
          <stop offset="0" stopColor="#3a2b0a" />
          <stop offset="0.6" stopColor="#140f05" />
          <stop offset="1" stopColor="#080705" />
        </radialGradient>
      </defs>
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${id}-bg)`} />
      <line x1={120} y1={FLOOR} x2={1480} y2={FLOOR} stroke="#3a2f12" strokeWidth={2} />
      {drawOrder.map((p) => {
        const Draw = models[p.kind].draw;
        return (
          <g key={p.id} opacity={behind(p) ? 0.5 : undefined}>
            <Draw p={p} f={f} />
          </g>
        );
      })}
      <Dimension label={metres(model.width)} x1={f.X(0)} y1={FLOOR + 40} x2={right} y2={FLOOR + 40} tx={(f.X(0) + right) / 2} ty={FLOOR + 76} />
      <Dimension label={metres(model.height)} x1={right + 50} y1={f.Y(0)} x2={right + 50} y2={f.Y(model.height)} tx={right + 90} ty={(f.Y(0) + f.Y(model.height)) / 2} rotate={-90} />
    </svg>
  );
}
