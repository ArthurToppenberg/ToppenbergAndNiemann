// The read-only 3D view the lights are programmed against: the whole stage as the editor draws it, but in a dim
// room with haze, so what the lights do shows. Each emitter of a light throws a beam through the haze, lights the
// floor and the truss like a spotlight, and glows. Nothing on the stage can be picked, moved or deleted here: the camera
// turns and zooms, and the only things that can be moved are the loose nodes of a path (setNodes), with X Y Z arrows on one of them. Browser only; show.tsx loads it with import(). The scene is in mm, y up.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { emitterColor, fixtureById, type Fixture, type LightsData } from "@app/fixtures";
import type { TrussData } from "@app/truss";
import { isLight, restoreAll } from "./design";
import { rememberCamera } from "./camera-memory";
import { nodeColor } from "./node-colors";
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

/** A point in the scene, in mm. */
export type Point = [number, number, number];

/** How big a node is, in mm. */
const NODE_RADIUS = 120;
/** How close a dragged node has to come to another one's place on an axis to snap to it, as a part of its distance from the camera. */
const SNAP = 0.02;
/** The rope between the points: its thickness in mm and its colour. */
const ROPE_RADIUS = 25;
const ROPE_COLOR = "#c9a66b";
/** The colour of the ring that shows a dragged node is as far from the middle (where the DJ stands, on the origin) as another. */
const RING_COLOR = "#fbbf24";
/** The colour of what shows that a dragged node is level with another on an axis. */
const AXIS_COLORS = { x: "#f87171", y: "#4ade80", z: "#60a5fa" };

/** The points of the path being placed, in order (null where not placed yet), and which one has the arrows. Point n is called n + 1. */
export type Nodes = { points: (Point | null)[]; active: number | null };

/** A name in white on a transparent square, to lie over a node. */
function nameSprite(name: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.font = "bold 96px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#000000";
  ctx.strokeText(name, 64, 68);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(name, 64, 68);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, depthTest: false, transparent: true }));
  sprite.scale.setScalar(NODE_RADIUS * 2.5);
  sprite.renderOrder = 3;
  return sprite;
}

export type MountedShow = {
  /** Shows the nodes of a path, with arrows on the active one (by index): it is put in the middle of the stage if it isn't placed yet (`onNodeMove` is told).
   * While there are nodes the haze, beams and glow are off, so they can be placed. Null shows no nodes and the stage as it was. */
  setNodes: (nodes: Nodes | null) => void;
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
export function mountShow(host: HTMLElement, truss: TrussData, lights: LightsData, covered = 0, onNodeMove?: (index: number, at: Point) => void): MountedShow {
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
  // Where it was left, if it was; else far enough back to see it all.
  if (!rememberCamera("tn-app:camera:show", camera, controls)) {
    controls.target.copy(around.center);
    camera.position.copy(around.center).addScaledVector(away, distance);
  }

  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.5, 0.1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const render = () => {
    camera.updateMatrixWorld();
    composer.render();
  };

  /** The haze, beams and glow are off while a path is being placed. */
  let placing = false;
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
      beam.visible = !placing && r + g + b > 0;
      spot.color.copy(color);
    }
    render();
  };
  setLevels({});

  controls.addEventListener("change", render);

  const nodeGeometry = new THREE.SphereGeometry(NODE_RADIUS, 24, 16);
  /** One ball for each point, made when first needed. */
  const nodes: THREE.Mesh[] = [];
  const nodeAt = (index: number) => {
    while (nodes.length <= index) {
      const mesh = new THREE.Mesh(nodeGeometry, new THREE.MeshBasicMaterial({ color: nodeColor(nodes.length), fog: false, depthTest: false, transparent: true, opacity: 0.85 }));
      mesh.add(nameSprite(String(nodes.length + 1)));
      mesh.renderOrder = 2;
      mesh.visible = false;
      scene.add(mesh);
      nodes.push(mesh);
    }
    return nodes[index];
  };
  const gizmo = new TransformControls(camera, view.canvas);
  Object.assign(gizmo, { showXY: false, showYZ: false, showXZ: false });
  /** The rope from point 1 to point 2, on to point 3 and so on, through the points that are placed. */
  const rope = new THREE.Group();
  scene.add(rope);
  const ropeMaterial = new THREE.MeshBasicMaterial({ color: ROPE_COLOR, fog: false });
  const updateRope = () => {
    for (const piece of [...rope.children] as THREE.Mesh[]) {
      rope.remove(piece);
      piece.geometry.dispose();
    }
    const placed = nodes.filter((mesh) => mesh.visible);
    for (let i = 1; i < placed.length; i++) {
      const from = placed[i - 1].position;
      const to = placed[i].position;
      const length = from.distanceTo(to);
      if (length < 1) continue;
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(ROPE_RADIUS, ROPE_RADIUS, length, 8), ropeMaterial);
      piece.position.copy(from).add(to).multiplyScalar(0.5);
      piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      rope.add(piece);
    }
  };
  /** What shows which axes the dragged node is level with another on: a flat sheet for each, and a bar between the two when two axes are, so they stand in line. */
  const guides = new THREE.Group();
  scene.add(guides);
  const sheetGeometry = new THREE.PlaneGeometry(6000, 6000);
  const guideMaterials = Object.fromEntries(
    (["x", "y", "z"] as const).map((k) => [k, { sheet: new THREE.MeshBasicMaterial({ color: AXIS_COLORS[k], fog: false, depthTest: false, depthWrite: false, transparent: true, opacity: 0.14, side: THREE.DoubleSide }), bar: new THREE.MeshBasicMaterial({ color: AXIS_COLORS[k], fog: false, depthTest: false, transparent: true })}]),
  ) as Record<"x" | "y" | "z", { sheet: THREE.MeshBasicMaterial; bar: THREE.MeshBasicMaterial }>;
  const ringMaterial = new THREE.MeshBasicMaterial({ color: RING_COLOR, fog: false, depthTest: false, transparent: true, opacity: 0.9 });
  const clearGuides = () => {
    for (const guide of [...guides.children] as THREE.Mesh[]) {
      guides.remove(guide);
      if (guide.geometry !== sheetGeometry) guide.geometry.dispose();
    }
  };
  const showGuides = (node: THREE.Mesh) => {
    clearGuides();
    const axes = ["x", "y", "z"] as const;
    for (const other of nodes) {
      if (other === node || !other.visible) continue;
      const level = axes.filter((k) => Math.abs(other.position[k] - node.position[k]) < 0.5);
      for (const k of level) {
        const sheet = new THREE.Mesh(sheetGeometry, guideMaterials[k].sheet);
        sheet.position.copy(other.position);
        if (k === "x") sheet.rotation.y = Math.PI / 2;
        if (k === "y") sheet.rotation.x = Math.PI / 2;
        sheet.renderOrder = 1;
        guides.add(sheet);
      }
      // As far from the middle, level with the floor, as the other: a ring about the middle through both.
      if (Math.abs(Math.hypot(other.position.x, other.position.z) - Math.hypot(node.position.x, node.position.z)) < 0.5) {
        const radius = Math.hypot(node.position.x, node.position.z);
        for (const y of new Set([node.position.y, other.position.y])) {
          if (radius < 1) continue;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 12, 6, 128), ringMaterial);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = y;
          ring.renderOrder = 2;
          guides.add(ring);
        }
      }
      // Level on two axes: the third is the line they stand on.
      if (level.length === 2) {
        const along = axes.find((k) => !level.includes(k))!;
        const length = Math.abs(other.position[along] - node.position[along]);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(along === "x" ? length : 30, along === "y" ? length : 30, along === "z" ? length : 30), guideMaterials[along].bar);
        bar.position.copy(other.position).add(node.position).multiplyScalar(0.5);
        bar.renderOrder = 2;
        guides.add(bar);
      }
    }
  };
  gizmo.addEventListener("dragging-changed", (e) => {
    controls.enabled = !e.value;
    if (!e.value) {
      clearGuides();
      render();
    }
  });
  gizmo.addEventListener("change", render);
  gizmo.addEventListener("objectChange", () => {
    const index = nodes.indexOf(gizmo.object as THREE.Mesh);
    if (index < 0) return;
    const node = nodes[index];
    // Along the axis being dragged, it snaps to the other points' place on that axis when it comes close to it. Close is a bit of the screen, so it is the same at any distance.
    const axis = gizmo.axis?.toLowerCase();
    if (axis === "x" || axis === "y" || axis === "z") {
      const reach = camera.position.distanceTo(node.position) * SNAP;
      const dragged = node.position[axis];
      let nearest = reach;
      let snapped = false;
      for (const other of nodes) {
        const gap = Math.abs(other.position[axis] - dragged);
        if (other !== node && other.visible && gap < nearest) {
          nearest = gap;
          snapped = true;
          node.position[axis] = other.position[axis];
        }
      }
      // Otherwise, along X or Z it snaps to as far from the middle as another point, the way round it already is.
      if (!snapped && axis !== "y") {
        const across = axis === "x" ? node.position.z : node.position.x;
        for (const other of nodes) {
          if (other === node || !other.visible) continue;
          const room = Math.hypot(other.position.x, other.position.z) ** 2 - across ** 2;
          if (room < 0) continue;
          const spot = Math.sign(dragged || 1) * Math.sqrt(room);
          if (Math.abs(spot - dragged) < nearest) {
            nearest = Math.abs(spot - dragged);
            node.position[axis] = spot;
          }
        }
      }
    }
    showGuides(node);
    updateRope();
    // The change that came before this one has already been drawn, before the snap.
    render();
    onNodeMove?.(index, node.position.toArray());
  });
  const gizmoHelper = gizmo.getHelper();
  scene.add(gizmoHelper);
  const fog = scene.fog as THREE.FogExp2;
  const setNodes = (next: Nodes | null) => {
    placing = next !== null;
    fog.density = placing ? 0 : HAZE.density;
    bloom.enabled = !placing;
    gizmo.detach();
    nodes.forEach((mesh) => (mesh.visible = false));
    next?.points.forEach((at, index) => {
      const mesh = nodeAt(index);
      mesh.visible = true;
      if (at) mesh.position.fromArray(at);
      else if (next.active === index) {
        mesh.position.copy(around.center);
        onNodeMove?.(index, mesh.position.toArray());
      } else mesh.visible = false;
    });
    if (next?.active != null) gizmo.attach(nodeAt(next.active));
    updateRope();
    setLevels(levels);
  };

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
    setNodes,
    dispose() {
      resize.disconnect();
      gizmo.dispose();
      clearGuides();
      nodes.forEach((mesh) => (mesh.visible = false));
      updateRope();
      ropeMaterial.dispose();
      ringMaterial.dispose();
      scene.remove(gizmoHelper, guides, rope, ...nodes);
      sheetGeometry.dispose();
      Object.values(guideMaterials).forEach((m) => {
        m.sheet.dispose();
        m.bar.dispose();
      });
      nodeGeometry.dispose();
      nodes.forEach((mesh) => (mesh.material as THREE.Material).dispose());
      for (const sprite of nodes.flatMap((mesh) => mesh.children as THREE.Sprite[])) {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
      composer.dispose();
      const gl = view.canvas.getContext("webgl2") ?? view.canvas.getContext("webgl");
      view.dispose();
      // Lets go of the GPU context now, so a page opened over and over doesn't run the browser out of them.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
