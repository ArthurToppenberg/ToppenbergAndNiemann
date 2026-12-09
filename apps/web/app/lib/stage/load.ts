// Turns a stage design (a JSON file, see stage.schema.json) into a StageModel.
//
// A design only says which piece goes where; the builders of the truss, light and gear packages supply the names, sizes and
// details. That keeps part names exact, which matters because the inventory counts pieces by name.
// Anything malformed throws with the stage, the part and the field, so a typo fails the build
// instead of drawing something wrong.

import { SPEAKERS, djTable, smokeMachine, speaker, subwoofer, type SpeakerModel } from "@app/objects";
import { corner, cross, straight, tee, type Direction } from "@app/truss";
import { euroLongLight, euroShortLight, ledPar, movingHead, stairville } from "./lights";
import { defineStage, type StageModel, type StagePart } from "./model";

type LightDirection = "horizontal" | "vertical";

/** One entry in a design's `parts` list. Positions are the bottom-left corner, in mm. */
export type PartSpec =
  | { type: "straight"; id: string; x: number; y: number; z?: number; length: number; direction: Direction; note?: string }
  | { type: "corner"; id: string; x: number; y: number; z?: number; mirror?: boolean; flip?: boolean; depthwise?: boolean; note?: string }
  | { type: "tee"; id: string; x: number; y: number; note?: string }
  | { type: "cross"; id: string; x: number; y: number; note?: string }
  | { type: "euro-long"; id: string; x: number; y: number; direction?: LightDirection; note?: string }
  | { type: "euro-short"; id: string; x: number; y: number; note?: string }
  | { type: "stairville"; id: string; x: number; y: number; direction: LightDirection; note?: string }
  | { type: "moving-head"; id: string; x: number; y: number; note?: string }
  | { type: "led-par"; id: string; x: number; y: number; note?: string }
  | { type: "smoke-machine"; id: string; x: number; y: number; note?: string }
  | { type: "speaker"; id: string; model: SpeakerModel; x: number; y: number; note?: string }
  | { type: "subwoofer"; id: string; x: number; y: number; note?: string }
  | { type: "dj-table"; id: string; x: number; note?: string };

export type StageSpec = { id: string; name: string; parts: PartSpec[] };

type Field = "number" | "string" | "boolean" | "direction" | "run" | "speaker";
type Rule = { required: Record<string, Field>; optional: Record<string, Field> };

const placed = { x: "number", y: "number" } as const;
const rules: Record<PartSpec["type"], Rule> = {
  straight: { required: { ...placed, length: "number", direction: "run" }, optional: { z: "number" } },
  corner: { required: placed, optional: { z: "number", mirror: "boolean", flip: "boolean", depthwise: "boolean" } },
  tee: { required: placed, optional: {} },
  cross: { required: placed, optional: {} },
  "euro-long": { required: placed, optional: { direction: "direction" } },
  "euro-short": { required: placed, optional: {} },
  stairville: { required: { ...placed, direction: "direction" }, optional: {} },
  "moving-head": { required: placed, optional: {} },
  "led-par": { required: placed, optional: {} },
  "smoke-machine": { required: placed, optional: {} },
  speaker: { required: { model: "speaker", ...placed }, optional: {} },
  subwoofer: { required: placed, optional: {} },
  "dj-table": { required: { x: "number" }, optional: {} },
};

const fits = (value: unknown, field: Field) =>
  field === "number"
    ? typeof value === "number" && Number.isFinite(value)
    : field === "direction"
      ? value === "horizontal" || value === "vertical"
      : field === "run"
        ? value === "horizontal" || value === "vertical" || value === "depth"
        : field === "speaker"
          ? typeof value === "string" && value in SPEAKERS
          : typeof value === field;

const describe: Record<Field, string> = {
  number: "a number (mm)",
  string: "text",
  boolean: "true or false",
  direction: `"horizontal" or "vertical"`,
  run: `"horizontal", "vertical" or "depth"`,
  speaker: `one of ${Object.keys(SPEAKERS).map((m) => `"${m}"`).join(", ")}`,
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function checkPart(raw: unknown, where: string): PartSpec {
  if (!isObject(raw)) throw new Error(`${where}: must be an object`);
  const type = raw.type;
  if (typeof type !== "string" || !(type in rules)) {
    throw new Error(`${where}: "type" must be one of ${Object.keys(rules).join(", ")}`);
  }
  const rule = rules[type as PartSpec["type"]];
  const fields: Record<string, Field> = { id: "string", ...rule.required, ...rule.optional, note: "string" };
  for (const key of Object.keys(raw)) {
    if (key !== "type" && !(key in fields)) throw new Error(`${where}: unknown field "${key}" for a ${type}`);
  }
  for (const [key, field] of Object.entries(fields)) {
    const optional = key === "note" || key in rule.optional;
    if (raw[key] === undefined) {
      if (!optional) throw new Error(`${where}: "${key}" is missing`);
    } else if (!fits(raw[key], field)) {
      throw new Error(`${where}: "${key}" must be ${describe[field]}`);
    }
  }
  if (type === "straight" && (raw.length as number) <= 0) throw new Error(`${where}: "length" must be above 0`);
  if (raw.z !== undefined && (raw.z as number) < 0) throw new Error(`${where}: "z" must be 0 or more (mm behind the front)`);
  return raw as PartSpec;
}

function build(p: PartSpec): StagePart {
  switch (p.type) {
    case "straight":
      return straight(p.id, p.x, p.y, p.length, p.direction, p.note, p.z);
    case "corner":
      return corner(p.id, p.x, p.y, p.mirror, p.note, p.flip, p.z, p.depthwise);
    case "tee":
      return tee(p.id, p.x, p.y, p.note);
    case "cross":
      return cross(p.id, p.x, p.y, p.note);
    case "euro-long":
      return euroLongLight(p.id, p.x, p.y, p.note, p.direction);
    case "euro-short":
      return euroShortLight(p.id, p.x, p.y, p.note);
    case "stairville":
      return stairville(p.id, p.x, p.y, p.direction, p.note);
    case "moving-head":
      return movingHead(p.id, p.x, p.y, p.note);
    case "led-par":
      return ledPar(p.id, p.x, p.y, p.note);
    case "smoke-machine":
      return smokeMachine(p.id, p.x, p.y, p.note);
    case "speaker":
      return speaker(p.id, p.model, p.x, p.y, p.note);
    case "subwoofer":
      return subwoofer(p.id, p.x, p.y, p.note);
    case "dj-table":
      return djTable(p.id, p.x, p.note);
  }
}

/** Validates a stage design (usually an imported JSON file) and builds its model. */
export function loadStage(design: unknown): StageModel {
  if (!isObject(design)) throw new Error("A stage design must be a JSON object");
  const { id, name, parts } = design;
  if (typeof id !== "string" || !id) throw new Error(`A stage design needs an "id"`);
  const stage = `Stage "${id}"`;
  if (typeof name !== "string" || !name) throw new Error(`${stage}: "name" is missing`);
  if (!Array.isArray(parts) || parts.length === 0) throw new Error(`${stage}: "parts" must be a non-empty list`);
  for (const key of Object.keys(design)) {
    if (!["$schema", "id", "name", "parts"].includes(key)) throw new Error(`${stage}: unknown field "${key}"`);
  }
  const seen = new Set<string>();
  const specs = parts.map((raw, i) => {
    const label = isObject(raw) && typeof raw.id === "string" ? ` ("${raw.id}")` : "";
    const spec = checkPart(raw, `${stage}, part ${i + 1}${label}`);
    if (seen.has(spec.id)) throw new Error(`${stage}: part id "${spec.id}" is used twice`);
    seen.add(spec.id);
    return spec;
  });
  return defineStage(id, name, specs.map(build));
}
