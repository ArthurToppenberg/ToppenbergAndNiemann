// Building blocks for the 3D models: a collector that merges geometry per material, and helpers for
// boxes and tubes. All sizes are in mm, in the model's own frame:
// x right, y up from the floor, z towards the viewer.

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Vec = [number, number, number];
export type Box = { min: Vec; max: Vec };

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
  knob: () => new THREE.MeshStandardMaterial({ color: "#6d7178", metalness: 0.3, roughness: 0.45 }),
  screen: () => new THREE.MeshStandardMaterial({ color: "#101c2b", emissive: "#1d4468", emissiveIntensity: 0.7 }),
  wood: () => new THREE.MeshStandardMaterial({ color: "#c9a56b", roughness: 0.9 }),
  woodPale: () => new THREE.MeshStandardMaterial({ color: "#e0c795", roughness: 0.9 }),
  woodDark: () => new THREE.MeshStandardMaterial({ color: "#a9824d", roughness: 0.92 }),
  pressedWood: () => new THREE.MeshStandardMaterial({ color: "#8a6a45", roughness: 0.95 }),
  nail: () => new THREE.MeshStandardMaterial({ color: "#3b3b40", metalness: 0.6, roughness: 0.45 }),
  person: () => new THREE.MeshStandardMaterial({ color: "#9a8f80", roughness: 0.85 }),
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

/** Box from a front-view rectangle plus a depth range. */
export const flat = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({
  min: [Math.min(x0, x1), Math.min(y0, y1), z0],
  max: [Math.max(x0, x1), Math.max(y0, y1), z1],
});
