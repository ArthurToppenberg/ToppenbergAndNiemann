// The read-only 3D view behind `<FixtureLocator>`: the whole stage as the editor draws it, with one light
// in the editor's selected look. No picking, no keys; the camera can still be turned and zoomed.
// Browser only; locator.tsx loads it with import(). The scene is in mm, y up.

import * as THREE from "three";
import type { LightsData } from "@app/fixtures";
import type { TrussData } from "@app/truss";
import { PIECES, isLight, posed, restoreDesign, restoreLights, type Placed } from "./design";
import { createModels, createView } from "./drawing";

/** How far the camera stands from the light, in mm, measured along the floor and up. */
const BACK = 3500;
const UP = 1800;
/** The camera looks from the front, as the editor's does, when the light is in the middle of the stage. */
const FRONT = new THREE.Vector3(-0.5, 0, 1);

export type MountedLocator = { dispose: () => void };

/**
 * Puts every piece in `scene`, the light `fixtureId` in the selected look, and says where the camera should
 * stand and look: null if there is no such light. Nothing is left out for lack of stock.
 */
export function buildStage(scene: THREE.Scene, truss: TrussData, lights: LightsData, fixtureId: string) {
  const models = createModels(scene);
  const stock = Object.fromEntries(PIECES.map((p) => [p.id, Number.POSITIVE_INFINITY]));
  const pieces: Placed[] = [...restoreDesign(truss, stock).pieces, ...restoreLights(lights, stock).pieces];

  let chosen: Placed | undefined;
  for (const p of pieces) {
    const group = models.add(p);
    if (p.id === fixtureId && isLight(p.piece)) {
      chosen = p;
      models.paint(group, "selected");
      models.select(group);
    }
  }

  let look: { target: THREE.Vector3; position: THREE.Vector3 } | null = null;
  if (chosen) {
    const at = posed(chosen).position;
    const middle = pieces.reduce((sum, p) => sum.add(p.position), new THREE.Vector3()).divideScalar(pieces.length);
    // From outside the stage, looking in at the light.
    const away = new THREE.Vector3(at.x - middle.x, 0, at.z - middle.z);
    if (away.length() < 500) away.copy(FRONT);
    away.setLength(BACK);
    look = { target: at, position: new THREE.Vector3(at.x + away.x, Math.max(at.y, 0) + UP, at.z + away.z) };
  }
  return { models, look };
}

/** Builds the stage in `host` with the light `fixtureId` highlighted and the camera on it. */
export function mountLocator(host: HTMLElement, truss: TrussData, lights: LightsData, fixtureId: string): MountedLocator {
  const view = createView(host);
  const { scene, camera, controls } = view;
  let models: ReturnType<typeof buildStage>["models"] | undefined;
  try {
    const stage = buildStage(scene, truss, lights, fixtureId);
    models = stage.models;
    if (stage.look) {
      controls.target.copy(stage.look.target);
      camera.position.copy(stage.look.position);
    }
  } catch (error) {
    models?.dispose();
    controls.dispose();
    view.dispose();
    throw error;
  }
  const built = models;

  const render = () => {
    camera.updateMatrixWorld();
    view.render();
  };
  controls.addEventListener("change", render);

  const resize = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    view.resize(w, h);
    render();
  });
  resize.observe(host);
  controls.update();
  render();

  return {
    dispose() {
      resize.disconnect();
      controls.dispose();
      built.dispose();
      const gl = view.canvas.getContext("webgl2") ?? view.canvas.getContext("webgl");
      view.dispose();
      // Lets go of the GPU context now, so popovers opened over and over don't run the browser out of them.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
