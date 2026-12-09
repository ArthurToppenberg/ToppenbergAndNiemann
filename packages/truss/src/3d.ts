// How truss looks in 3D. A builder adds geometry (in mm) to `parts` for one part, using its front-view
// box (p.x, p.y, p.w, p.h) and, where it has one, its depth p.d.
//
// Depth conventions: truss is centred on z = 0 (from -HALF to HALF). `ctx.onTruss` is true when the
// part overlaps truss in the front view; such parts mount on the truss's front face (z from HALF).
// Free-standing parts are centred on z = 0. Truss with a `z` (mm behind the front plane) is moved back
// by that much, and a "depth" run goes along z.

import * as THREE from "three";
import type { Part } from "@app/render";
import { Parts, type Vec } from "@app/render/3d";
import { TRUSS_KINDS, type TrussPart } from "./model";
import { BRACE_R, CHORD_R, RECEIVER, truss, type ChordEnd } from "./truss";

export type BuildContext = { onTruss: boolean };

export type Model3D<P extends Part = Part> = (parts: Parts, p: P, ctx: BuildContext) => void;

const overlaps = (a: Part, b: Part) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * A rig of parts as merged meshes, in mm: each part is built by the model under its kind in `models`. Lights
 * mount on the front plane's truss; truss set further back (a run going backwards) doesn't count.
 */
export function buildRig<P extends Part>(parts: P[], models: Record<string, Model3D<never>>): THREE.Group {
  const out = new Parts();
  const truss = parts.filter((p) => TRUSS_KINDS.includes(p.kind) && !(p as TrussPart).z);
  for (const p of parts) {
    const onTruss = !TRUSS_KINDS.includes(p.kind) && truss.some((t) => overlaps(p, t));
    (models[p.kind] as Model3D<P>)(out, p, { onTruss });
  }
  const group = new THREE.Group();
  group.add(...out.meshes());
  return group;
}

/** The chord is drawn this much thinner than its receivers, so they show as bands round it. */
const BAND = 1.2;

/** The receiver at the end of a chord: two raised bands, the open bore and the hole for the coupler pin. */
function receiver(parts: Parts, { at, out, side }: ChordEnd) {
  const point = (inwards: number, sideways = 0) => at.map((v, i) => v - out[i] * inwards + side[i] * sideways) as Vec;
  parts.tube("plate", point(0), point(12), CHORD_R, 12);
  parts.tube("plate", point(RECEIVER - 4), point(RECEIVER), CHORD_R, 12);
  parts.tube("cone", point(1), point(-0.4), 16, 12);
  parts.tube("cone", point(25, CHORD_R - BAND - 4), point(25, CHORD_R - BAND + 0.6), 6, 10);
}

/** Any truss part, straight section or junction: its tubes are laid out in truss.ts. */
export const trussModel: Model3D<TrussPart> = (parts, p) => {
  const t = truss(p);
  for (const { from, to } of t.chords) parts.tube("steel", from, to, CHORD_R - BAND, 12);
  for (const { from, to } of t.braces) parts.tube("steel", from, to, BRACE_R, 6);
  for (const c of t.bends) {
    const bend = new THREE.SphereGeometry(CHORD_R - BAND, 12, 8);
    bend.translate(...c);
    parts.add("steel", bend);
  }
  for (const end of t.ends) receiver(parts, end);
};
