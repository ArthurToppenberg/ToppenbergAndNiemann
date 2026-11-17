// Building blocks for the 3D models (models.ts): a collector that merges geometry per material,
// and helpers for boxes, tubes and square truss. All sizes are in mm, in the model's own frame:
// x right, y up from the floor, z towards the viewer. Truss is centred on z = 0.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { PROFILE } from "@app/stage";

export type Vec = [number, number, number];
export type Box = { min: Vec; max: Vec };

export const HALF = PROFILE / 2;
export const CHORD_R = 25;
export const BRACE_R = 10;

/** The materials a model can use, by name. Add one here before using it in a model. */
export const MATERIALS = {
  steel: () => new THREE.MeshStandardMaterial({ color: "#d4d7dc", metalness: 0.35, roughness: 0.35 }),
  plate: () => new THREE.MeshStandardMaterial({ color: "#8d9096", metalness: 0.35, roughness: 0.5 }),
  body: () => new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.6 }),
  grille: () => new THREE.MeshStandardMaterial({ color: "#262626", roughness: 0.9 }),
  cone: () => new THREE.MeshStandardMaterial({ color: "#0c0c0c", roughness: 0.5 }),
  led: () => new THREE.MeshStandardMaterial({ color: "#fff4d6", emissive: "#fff4d6", emissiveIntensity: 1.6 }),
  red: () => new THREE.MeshStandardMaterial({ color: "#ff5a5a", emissive: "#ff5a5a", emissiveIntensity: 1.4 }),
  green: () => new THREE.MeshStandardMaterial({ color: "#5aff8a", emissive: "#5aff8a", emissiveIntensity: 1.4 }),
  blue: () => new THREE.MeshStandardMaterial({ color: "#5a8cff", emissive: "#5a8cff", emissiveIntensity: 1.4 }),
  haze: () => new THREE.MeshStandardMaterial({ color: "#d8d8d8", transparent: true, opacity: 0.12, depthWrite: false }),
  table: () => new THREE.MeshStandardMaterial({ color: "#2e2e2e", roughness: 0.8 }),
  platter: () => new THREE.MeshStandardMaterial({ color: "#0c0c0c", roughness: 0.4 }),
  signal: () => new THREE.MeshStandardMaterial({ color: "#f5c242", emissive: "#f5c242", emissiveIntensity: 1.2 }),
} satisfies Record<string, () => THREE.Material>;
export type MaterialName = keyof typeof MATERIALS;
/** The materials a lamp (see `Parts.lamp`) can have: the glowing ones. */
export type LampMaterial = "led" | "red" | "green" | "blue";

/** Collects geometry per material and merges it, so a whole rig is a handful of draw calls. */
export class Parts {
  private groups = new Map<MaterialName, THREE.BufferGeometry[]>();
  private lamps: { material: LampMaterial; geometry: THREE.BufferGeometry; fixture: string }[] = [];

  /** Adds any geometry, already positioned in mm. */
  add(material: MaterialName, g: THREE.BufferGeometry) {
    // Merging needs matching attributes; three's built-in shapes all have position, normal, uv.
    const list = this.groups.get(material) ?? [];
    list.push(g.index ? g.toNonIndexed() : g);
    this.groups.set(material, list);
  }

  /** Axis-aligned box between two corners. */
  box(material: MaterialName, b: Box) {
    this.add(material, boxGeometry(b));
  }

  /**
   * A light that can be switched on its own: it stays a mesh of its own, with its own material, instead
   * of being merged with the rest (the light show drives each lamp separately). `fixture` names the
   * light it belongs to, so the lamps of one fixture (a par's three LEDs) can be driven together.
   */
  lamp(material: LampMaterial, g: THREE.BufferGeometry, fixture: string) {
    this.lamps.push({ material, geometry: g, fixture });
  }

  /** A box-shaped lamp. */
  lampBox(material: LampMaterial, b: Box, fixture: string) {
    this.lamp(material, boxGeometry(b), fixture);
  }

  /** Cylinder of radius `r` from point a to point b. */
  tube(material: MaterialName, a: Vec, b: Vec, r: number, sides = 8) {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const g = new THREE.CylinderGeometry(r, r, dir.length(), sides, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
    g.translate(from.x + dir.x / 2, from.y + dir.y / 2, from.z + dir.z / 2);
    this.add(material, g);
  }

  /** Flat disc of radius `r` and thickness `t` centred at `c`, facing +z (towards the viewer). */
  disc(material: MaterialName, c: Vec, r: number, t = 6, sides = 32) {
    const g = new THREE.CylinderGeometry(r, r, t, sides);
    g.rotateX(Math.PI / 2);
    g.translate(...c);
    this.add(material, g);
  }

  meshes(): THREE.Mesh[] {
    const merged = [...this.groups].map(([name, list]) => {
      const mesh = new THREE.Mesh(mergeGeometries(list), MATERIALS[name]());
      // The material's name, so the engine can find parts again (the DJ mixer's light, to animate it).
      mesh.name = name;
      return mesh;
    });
    const lamps = this.lamps.map(({ material, geometry, fixture }) => {
      const mesh = new THREE.Mesh(geometry, MATERIALS[material]());
      mesh.name = "lamp";
      mesh.userData = { fixture, material };
      return mesh;
    });
    return [...merged, ...lamps];
  }
}

function boxGeometry(b: Box): THREE.BoxGeometry {
  const size = b.max.map((v, i) => Math.max(v - b.min[i], 1)) as Vec;
  const g = new THREE.BoxGeometry(...size);
  g.translate(...(b.min.map((v, i) => v + size[i] / 2) as Vec));
  return g;
}

/** Box from a front-view rectangle plus a depth range (defaults to the truss depth). */
export const flat = (x0: number, x1: number, y0: number, y1: number, z0 = -HALF, z1 = HALF): Box => ({
  min: [Math.min(x0, x1), Math.min(y0, y1), z0],
  max: [Math.max(x0, x1), Math.max(y0, y1), z1],
});

/**
 * Square truss filling `b`, running along `axis` (0 = x, 1 = y, 2 = z): four chords on the edges,
 * and zigzag braces on each face.
 */
export function beam(parts: Parts, b: Box, axis: 0 | 1 | 2) {
  const [A, B] = ([0, 1, 2] as const).filter((i) => i !== axis);
  const at = (l: number, a: number, bb: number): Vec => {
    const v: Vec = [0, 0, 0];
    v[axis] = l;
    v[A] = a;
    v[B] = bb;
    return v;
  };
  const l0 = b.min[axis];
  const l1 = b.max[axis];
  const as = [b.min[A] + CHORD_R, b.max[A] - CHORD_R];
  const bs = [b.min[B] + CHORD_R, b.max[B] - CHORD_R];
  const chords: [number, number][] = [
    [as[0], bs[0]],
    [as[1], bs[0]],
    [as[1], bs[1]],
    [as[0], bs[1]],
  ];
  for (const [a, bb] of chords) parts.tube("steel", at(l0, a, bb), at(l1, a, bb), CHORD_R);
  const n = Math.max(1, Math.round((l1 - l0) / PROFILE));
  const step = (l1 - l0) / n;
  chords.forEach((c, face) => {
    const d = chords[(face + 1) % 4];
    for (let i = 0; i < n; i++) {
      const [p, q] = (i + face) % 2 === 0 ? [c, d] : [d, c];
      parts.tube("steel", at(l0 + step * i, ...p), at(l0 + step * (i + 1), ...q), BRACE_R, 6);
    }
  });
}

/**
 * Truss cube (one profile on each side) centred at `c`: chords on all twelve edges and one brace
 * across each face. Junctions (corner, cross) are built from one of these plus beams out of its faces;
 * the beams' chords line up with the cube's edges, so they run on through the junction.
 */
export function node(parts: Parts, c: Vec) {
  const e = HALF - CHORD_R;
  const at = (axis: number, along: number, a: number, b: number): Vec => {
    const v: Vec = [0, 0, 0];
    const [i, j] = [0, 1, 2].filter((k) => k !== axis);
    v[axis] = c[axis] + along;
    v[i] = c[i] + a;
    v[j] = c[j] + b;
    return v;
  };
  for (const axis of [0, 1, 2]) {
    for (const a of [-e, e]) for (const b of [-e, e]) parts.tube("steel", at(axis, -HALF, a, b), at(axis, HALF, a, b), CHORD_R);
  }
  for (const axis of [0, 1, 2]) {
    [-e, e].forEach((face, i) => parts.tube("steel", at(axis, face, -e, i === 0 ? -e : e), at(axis, face, e, i === 0 ? e : -e), BRACE_R, 6));
  }
}
