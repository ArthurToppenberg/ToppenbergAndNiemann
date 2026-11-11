// 3D rendering engine: builds a three.js scene of a stage model (@app/stage) and mounts it in an
// element. How each piece looks lives in models.ts; this file adds the floor, lighting and camera,
// and lets the viewer turn the stage.
//
// Loaded on demand by <Stage3D> (index.tsx), so three.js is only downloaded when a stage scrolls into view.

import * as THREE from "three";
import { PROFILE, TRUSS_KINDS, type StagePart } from "@app/stage";
import { HALF, Parts } from "./geometry";
import { models } from "./models";

const BG = "#0f0c07";

const overlaps = (a: StagePart, b: StagePart) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The whole rig as merged meshes, in mm. */
export function buildRig(parts: StagePart[]): THREE.Group {
  const out = new Parts();
  // Lights mount on the front plane's truss; truss set further back (a run going backwards) doesn't count.
  const truss = parts.filter((p) => TRUSS_KINDS.includes(p.kind) && !p.z);
  for (const p of parts) {
    const onTruss = !TRUSS_KINDS.includes(p.kind) && truss.some((t) => overlaps(p, t));
    models[p.kind](out, p, { onTruss });
  }
  const group = new THREE.Group();
  group.add(...out.meshes());
  return group;
}

export type StageScene = { parts: StagePart[]; width: number; height: number };

/**
 * Draws the stage into `host` and lets the viewer turn it by dragging sideways (and tilt it with a
 * mouse). Renders only when something changes. Returns a function that tears everything down.
 */
export function mountStage(host: HTMLElement, { parts, width, height }: StageScene): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(BG);
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  // Vertical swipes keep scrolling the page on touch screens; sideways drags turn the stage.
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 8, 18);
  const rig = buildRig(parts);
  rig.scale.setScalar(1 / 1000);
  rig.position.x = -width / 2000;
  scene.add(rig);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64),
    new THREE.MeshStandardMaterial({ color: "#16120a", roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  scene.add(new THREE.HemisphereLight("#fff6e0", "#1a1408", 1.4));
  const key = new THREE.DirectionalLight("#ffffff", 2.2);
  key.position.set(-4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#f5c242", 0.9);
  rim.position.set(5, 3, -6);
  scene.add(rim);
  // Warm wash on the floor in front of the rig, as if the lights were on.
  const wash = new THREE.PointLight("#fff1cc", 6, 6, 1.6);
  wash.position.set(0, height / 2000, 1.2);
  scene.add(wash);

  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
  // How far back the truss reaches from the front face, in mm; just the profile for a flat rig.
  const depth = Math.max(PROFILE, ...parts.map((p) => (p.z ?? 0) + (TRUSS_KINDS.includes(p.kind) ? (p.d ?? PROFILE) : 0)));
  const target = new THREE.Vector3(0, (height * 0.56) / 1000, Math.min(-0.2, (HALF - depth / 2) / 1000));
  let azimuth = -0.45;
  let elevation = 0.16;
  // Wheel zoom, as a multiple of the fitted distance: below 1 is closer.
  const ZOOM_MIN = 0.4;
  const ZOOM_MAX = 1.6;
  let zoom = 1;

  const render = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Far enough back that the whole rig fits at any angle, with some air around it.
    const radius = Math.hypot(width / 2000, height / 2000, Math.max(0.6, depth / 2000));
    const fit = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
    const distance = fit * 0.92 * zoom;
    camera.position.set(
      target.x + distance * Math.sin(azimuth) * Math.cos(elevation),
      target.y + distance * Math.sin(elevation),
      target.z + distance * Math.cos(azimuth) * Math.cos(elevation),
    );
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  let drag: { id: number; x: number; y: number } | null = null;
  const down = (e: PointerEvent) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.style.cursor = "grabbing";
  };
  const move = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) > 2) canvas.setPointerCapture(e.pointerId);
    azimuth -= dx * 0.005;
    if (e.pointerType === "mouse") elevation = THREE.MathUtils.clamp(elevation + dy * 0.004, 0.02, 0.7);
    drag.x = e.clientX;
    drag.y = e.clientY;
    render();
  };
  const up = (e: PointerEvent) => {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    canvas.style.cursor = "grab";
  };
  // Scrolling over the model zooms it. At either limit the wheel is let through, so the page
  // still scrolls once the model is as close or as far as it goes.
  const wheel = (e: WheelEvent) => {
    // Pixel deltas from trackpads are small and many; line/page deltas from some mice are coarse.
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    const next = THREE.MathUtils.clamp(zoom * Math.exp(dy * 0.0015), ZOOM_MIN, ZOOM_MAX);
    if (next === zoom) return;
    e.preventDefault();
    zoom = next;
    render();
  };
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  const resize = new ResizeObserver(render);
  resize.observe(host);
  render();

  return () => {
    resize.disconnect();
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    renderer.dispose();
    canvas.remove();
  };
}
