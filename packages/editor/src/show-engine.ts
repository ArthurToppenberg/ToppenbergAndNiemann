// The read-only 3D view the lights are programmed against: the whole stage as the editor draws it, but in a dim
// room with haze, so what the lights do shows. Each emitter of a light throws a beam through the haze, lights the
// floor and the truss like a spotlight, and glows. Nothing can be picked, moved or deleted here: no pointer or key
// listeners, only the camera turns and zooms. Browser only; show.tsx loads it with import(). The scene is in mm, y up.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { emitterColor, fixtureById, type Fixture, type LightsData } from "@app/fixtures";
import type { TrussData } from "@app/truss";
import { isLight, restoreAll } from "./design";
import { createModels, createView } from "./drawing";

/** How much of the studio lights is left: enough to see the truss by, no more. */
const ROOM = 0.08;
/** The haze in the air, as the density of exponential fog (the scene is in mm), and its colour, which is also the background's. */
const HAZE = { density: 0.00004, color: "#16130e" };
/** The Stairville throws a 30° beam: this is half of it. */
const SPREAD = THREE.MathUtils.degToRad(15);
/** How far a beam shows in the haze, in mm, and how wide it is at its start. */
const BEAM_LENGTH = 12000;
const BEAM_START = 40;
/** How bright a beam is in the haze, at full colour. */
const BEAM_STRENGTH = 0.035;
/** What a spotlight at full colour gives, in candela; the light dies away with the square of the distance, in mm. */
const SPOT_INTENSITY = 2.5e6;

const BEAM_GEOMETRY = (() => {
  const g = new THREE.CylinderGeometry(BEAM_START + Math.tan(SPREAD) * BEAM_LENGTH, BEAM_START, BEAM_LENGTH, 24, 1, true);
  // Along z, from the emitter outwards.
  return g.rotateX(Math.PI / 2).translate(0, 0, BEAM_LENGTH / 2);
})();

/** A beam in the haze: brightest at its middle and fading out at its edges and along its length. Adds up with the others. */
function beamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0, 0, 0) }, uLength: { value: BEAM_LENGTH }, uStrength: { value: BEAM_STRENGTH } },
    vertexShader: /* glsl */ `
      uniform float uLength;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vAlong;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -viewPosition.xyz;
        vAlong = position.z / uLength;
        gl_Position = projectionMatrix * viewPosition;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vAlong;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float along = clamp(vAlong, 0.0, 1.0);
        float density = pow(facing, 2.0) * pow(1.0 - along, 2.0) * smoothstep(0.0, 0.03, along);
        gl_FragColor = vec4(uColor * density * uStrength, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export type MountedShow = {
  /** What each light's channels send: the level (0-255) of each channel of each placed light, in its profile's order, by the light's id. A light that isn't in it is dark. */
  setLevels: (levels: Record<string, number[]>) => void;
  dispose: () => void;
};

/** What one emitter of a placed light is made of in the scene. */
type Emitter = { id: string; fixture: Fixture; index: number; beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; spot: THREE.SpotLight };

/**
 * Builds the stage in `host`. `covered` is how much of the bottom of `host` something is laid over, from 0 to 1:
 * the stage is put in the part that shows.
 */
export function mountShow(host: HTMLElement, truss: TrussData, lights: LightsData, covered = 0): MountedShow {
  const view = createView(host);
  const { renderer, scene, camera, controls } = view;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const models = createModels(scene, { outlines: false });
  const emitters: Emitter[] = [];
  const beamMaterials: THREE.ShaderMaterial[] = [];
  /** Everything on the stage, starting with the DJ booth in the middle. */
  const stage = new THREE.Box3(new THREE.Vector3(-1000, 0, -600), new THREE.Vector3(1000, 1800, 600));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#2b2822", roughness: 0.75 }));

  try {
    // The room is dim, so the lights are what you see.
    view.lights.forEach((light) => (light.intensity *= ROOM));
    (view.grid.material as THREE.LineBasicMaterial).opacity = 0.35;
    (view.grid.material as THREE.LineBasicMaterial).transparent = true;
    scene.background = new THREE.Color(HAZE.color);
    scene.fog = new THREE.FogExp2(HAZE.color, HAZE.density);
    floor.position.y = -2;
    scene.add(floor);

    for (const p of restoreAll(truss, lights)) {
      const group = models.add(p);
      stage.expandByObject(group);
      const fixture = isLight(p.piece) ? fixtureById(p.piece.id) : undefined;
      if (!fixture) continue;
      fixture.profile.emitters.forEach((emitter, index) => {
        const [x, y, z] = emitter.position;
        // Both stay in the light's own frame, so they turn with it: out of the face is +z.
        const beam = new THREE.Mesh(BEAM_GEOMETRY, beamMaterial());
        beam.position.set(x, y, z);
        beam.visible = false;
        beam.renderOrder = 1;
        // All made now and only ever changed in colour: a different number of lights would recompile every material.
        const spot = new THREE.SpotLight("#000000", SPOT_INTENSITY, 0, SPREAD, 0.6, 2);
        spot.position.set(x, y, z);
        spot.target.position.set(x, y, z + 1000);
        group.add(beam, spot, spot.target);
        beamMaterials.push(beam.material);
        emitters.push({ id: p.id, fixture, index, beam, spot });
      });
    }
    models.showEmitters(true);
  } catch (error) {
    models.dispose();
    composer.dispose();
    controls.dispose();
    view.dispose();
    throw error;
  }

  // The camera stands where the editor's does, far enough back for all of the stage to fit in what is not covered.
  const around = stage.getBoundingSphere(new THREE.Sphere());
  const visible = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (1 - covered);
  const distance = THREE.MathUtils.clamp((0.8 * around.radius) / Math.sin(Math.atan(visible)), controls.minDistance, controls.maxDistance);
  const away = camera.position.clone().sub(controls.target).normalize();
  controls.target.copy(around.center);
  camera.position.copy(around.center).addScaledVector(away, distance);

  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.5, 0.1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const render = () => {
    camera.updateMatrixWorld();
    composer.render();
  };

  let levels: Record<string, number[]> = {};
  const setLevels = (next: Record<string, number[]>) => {
    // A light that isn't patched sends nothing.
    levels = Object.fromEntries([...new Set(emitters.map((e) => e.id))].map((id) => [id, next[id] ?? []]));
    models.setLevels(levels);
    const color = new THREE.Color();
    for (const { id, fixture, index, beam, spot } of emitters) {
      const [r, g, b] = emitterColor(fixture.profile, fixture.profile.emitters[index], levels[id]);
      // Straight, not as an sRGB colour: a light at a quarter of its level throws about a quarter of the light.
      color.setRGB(r / 255, g / 255, b / 255);
      beam.material.uniforms.uColor.value.copy(color);
      beam.visible = r + g + b > 0;
      spot.color.copy(color);
    }
    render();
  };
  setLevels({});

  controls.addEventListener("change", render);

  const resize = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    view.resize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    // What covers the bottom hides that much of the picture: the stage is moved up into the rest.
    camera.setViewOffset(w, h, 0, Math.round((h * covered) / 2), w, h);
    render();
  });
  resize.observe(host);
  controls.update();
  render();

  return {
    setLevels,
    dispose() {
      resize.disconnect();
      controls.dispose();
      models.dispose();
      beamMaterials.forEach((m) => m.dispose());
      floor.geometry.dispose();
      floor.material.dispose();
      composer.dispose();
      const gl = view.canvas.getContext("webgl2") ?? view.canvas.getContext("webgl");
      view.dispose();
      // Lets go of the GPU context now, so a page opened over and over doesn't run the browser out of them.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
