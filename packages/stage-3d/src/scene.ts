// What every 3D view of ours shares: the renderer, the studio lights and the cleanup. Used by the
// stage viewer (engine.ts) and the truss editor (editor-engine.ts).

import * as THREE from "three";

export const BG = "#0f0c07";

export function createRenderer(options?: THREE.WebGLRendererParameters): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true, ...options });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(BG, options?.alpha ? 0 : 1);
  return renderer;
}

/** A soft fill from above, a white key light and a warm rim light from behind. */
export function studioLights() {
  const hemi = new THREE.HemisphereLight("#fff6e0", "#1a1408", 1.4);
  const key = new THREE.DirectionalLight("#ffffff", 2.2);
  key.position.set(-4, 6, 8);
  const rim = new THREE.DirectionalLight("#f5c242", 0.9);
  rim.position.set(5, 3, -6);
  return [hemi, key, rim] as const;
}

/** Frees the geometry and materials of every mesh under `root`. */
export function disposeMeshes(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}
