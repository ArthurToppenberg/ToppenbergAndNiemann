// A stage is a list of parts from the truss, light and gear packages. Stages are designed as JSON files
// (see load.ts and stage.schema.json); the loader turns each entry into a part with those packages'
// builders, so names, sizes and details are never typed by hand.

import type { GearKind } from "@app/objects";
import type { LightPart } from "@app/fixtures";
import { TRUSS_KINDS, type TrussKind, type TrussPart } from "@app/truss";
import type { LightKind } from "./lights";

export type PartKind = TrussKind | LightKind | GearKind;

export type StagePart = TrussPart<PartKind> & LightPart<PartKind>;

export type StageModel = {
  id: string;
  name: string;
  parts: StagePart[];
  /** Overall bounding box in mm. */
  width: number;
  height: number;
  /** Pieces the stage needs, by part name. */
  required: Map<string, number>;
  /** Non-truss bill of materials, e.g. "4× Prolights Fury 400S moving head". */
  summary: string[];
};

export function defineStage(id: string, name: string, parts: StagePart[]): StageModel {
  const required = new Map<string, number>();
  for (const p of parts) required.set(p.name, (required.get(p.name) ?? 0) + 1);
  return {
    id,
    name,
    parts,
    width: Math.max(...parts.map((p) => p.x + p.w)),
    height: Math.max(...parts.map((p) => p.y + p.h)),
    required,
    summary: [...required]
      .filter(([n]) => !TRUSS_KINDS.includes(parts.find((p) => p.name === n)!.kind))
      .map(([n, count]) => `${count}× ${n}`),
  };
}
