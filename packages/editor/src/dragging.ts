// The three arrows on the selected piece, one per axis, to drag it and all joined to it by.

import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import type { Placed } from "./design-code";
import { dragDistance, type End } from "./joining";

/** What a drag takes along, noted when it starts. */
export type Held = {
  moving: Set<Placed>;
  /** The meshes of what is moving. */
  meshes: THREE.Object3D[];
  /** Its open ends, and those of everything else: what it could join. */
  mine: End[];
  others: End[];
  /** The lowest point of what is moving, in mm above the floor. */
  bottom: number;
};

export function createDragging(
  { camera, canvas, controls, scene }: { camera: THREE.Camera; canvas: HTMLCanvasElement; controls: OrbitControls; scene: THREE.Scene },
  on: {
    /** What a drag that starts now takes along, or null for nothing. */
    start: () => Held | null;
    /** The meshes have moved; `anchor` is the one with the arrows. */
    moved: (anchor: THREE.Object3D) => void;
    /** Let go: `moving` goes `offset` from where it was. */
    drop: (moving: Set<Placed>, offset: THREE.Vector3) => void;
    /** The arrows look different. */
    changed: () => void;
  },
) {
  const gizmo = new TransformControls(camera, canvas);
  Object.assign(gizmo, { showXY: false, showYZ: false, showXZ: false });
  scene.add(gizmo.getHelper());
  gizmo.addEventListener("dragging-changed", (e) => {
    controls.enabled = !e.value;
  });

  // Where each mesh was when the drag started, so they move in whole steps from there.
  let drag: (Omit<Held, "meshes"> & { from: THREE.Vector3; meshes: { mesh: THREE.Object3D; from: THREE.Vector3 }[] }) | null = null;

  gizmo.addEventListener("mouseDown", () => {
    if (!gizmo.object) return;
    const held = on.start();
    if (!held) return;
    drag = { ...held, from: gizmo.object.position.clone(), meshes: held.meshes.map((mesh) => ({ mesh, from: mesh.position.clone() })) };
  });
  gizmo.addEventListener("objectChange", () => {
    const anchor = gizmo.object;
    if (!drag || !anchor || !gizmo.axis) return;
    const k = gizmo.axis.toLowerCase() as "x" | "y" | "z";
    let delta = dragDistance(k, anchor.position[k] - drag.from[k], drag.mine, drag.others);
    // Not down through the floor.
    if (k === "y") delta = Math.max(delta, Math.min(0, -drag.bottom));
    for (const { mesh, from } of drag.meshes) {
      mesh.position.copy(from);
      mesh.position[k] += delta;
    }
    on.moved(anchor);
  });
  gizmo.addEventListener("mouseUp", () => {
    const offset = drag && gizmo.object?.position.clone().sub(drag.from);
    if (drag && offset && offset.length() > 0.5) on.drop(drag.moving, offset);
    drag = null;
  });
  gizmo.addEventListener("change", on.changed);

  return {
    attach: (mesh: THREE.Object3D) => gizmo.attach(mesh),
    detach: () => gizmo.detach(),
    /** The pointer is on an arrow. */
    hovering: () => Boolean(gizmo.axis),
    /** An arrow is being dragged: it holds the piece. */
    active: () => drag !== null,
    dispose: () => gizmo.dispose(),
  };
}
