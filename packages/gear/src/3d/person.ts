// A standing person 1.80 m tall, to judge the size of everything else by.

import * as THREE from "three";
import type { Parts } from "@app/render/3d";
import { POSITIONS, TRIANGLES } from "./person-mesh";

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;

/** The figure standing on the floor at (0, 0, 0), facing +z. */
export function person(parts: Parts) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(POSITIONS))), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(TRIANGLES)), 1));
  g.computeVertexNormals();
  parts.add("person", g);
}
