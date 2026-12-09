// Where the camera of a 3D view stood when it was last moved, kept in this browser so a reload puts it back. Browser only.

import type * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

type Kept = { position: number[]; target: number[] };

const isVector = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number" && Number.isFinite(n));

/** Puts the camera where `key` last had it, and keeps it there from now on whenever it is moved. Returns whether it was put back. */
export function rememberCamera(key: string, camera: THREE.Camera, controls: OrbitControls): boolean {
  let restored = false;
  try {
    const kept = JSON.parse(window.localStorage.getItem(key) ?? "null") as Kept | null;
    if (kept && isVector(kept.position) && isVector(kept.target)) {
      camera.position.fromArray(kept.position);
      controls.target.fromArray(kept.target);
      controls.update();
      restored = true;
    }
  } catch {
    // Not readable: the camera starts where it would.
  }
  // Written when a turn, drag or zoom is over, not on every step of it.
  controls.addEventListener("end", () => {
    try {
      window.localStorage.setItem(key, JSON.stringify({ position: camera.position.toArray(), target: controls.target.toArray() } satisfies Kept));
    } catch {
      // Storage full or blocked: it just isn't kept.
    }
  });
  return restored;
}
