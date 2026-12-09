// Which drawing each kind of part gets, and in what order they are drawn. The looks live with the parts:
// truss, lights and gear each have a ./2d.

import type { Model2D } from "./drawing/frame";
import { SmokeMachine, Speaker, Subwoofer, Table } from "./drawing/gear";
import { LedPar, LightBar, MovingHead } from "./drawing/lights";
import { Stairville } from "./drawing/stairville";
import { Truss } from "./drawing/truss";
import type { PartKind, StagePart } from "./model";

/**
 * Every part kind's drawing and its layer: lower layers are drawn first. The table stands behind
 * the truss; lights and sound sit in front of it.
 */
export const models: Record<PartKind, { draw: Model2D<StagePart>; layer: number }> = {
  table: { draw: Table, layer: 0 },
  straight: { draw: Truss, layer: 1 },
  corner: { draw: Truss, layer: 1 },
  tee: { draw: Truss, layer: 1 },
  cross: { draw: Truss, layer: 1 },
  speaker: { draw: Speaker, layer: 2 },
  subwoofer: { draw: Subwoofer, layer: 2 },
  smoke: { draw: SmokeMachine, layer: 2 },
  euro: { draw: LightBar, layer: 3 },
  stairville: { draw: Stairville, layer: 3 },
  moving: { draw: MovingHead, layer: 3 },
  par: { draw: LedPar, layer: 3 },
};
