// 3D rendering engine: builds a three.js scene of a stage model (@app/stage) and mounts it in an
// element. How each piece looks lives in models.ts; this file adds the floor, lighting and camera,
// and lets the viewer turn the stage.
//
// Loaded on demand by <Stage3D> (index.tsx), so three.js is only downloaded when a stage scrolls into view.
// The stage can also play a short light show (`demo`): the lights change colour to a beat, and the
// moving heads sweep beams over the floor.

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

export type MountedStage = {
  /** Plays the light show once, then calls `onDone`. Does nothing if it is already playing. */
  demo: (onDone: () => void) => void;
  /** Tears everything down. A show still playing stops without calling `onDone`. */
  dispose: () => void;
};

/** How long the light show lasts. */
export const DEMO_MS = 5000;
/** Beats per second. Kept slow, so nothing flashes more than twice a second. */
const BEATS_PER_SECOND = 2;
const SHOW_COLOURS = ["#ff2d6f", "#2d8cff", "#35ff8a", "#ffb02d", "#b02dff"].map((c) => new THREE.Color(c));
const BEAM_LENGTH = 4800;
const BEAM_RADIUS = 650;

/** 0 → 1 over the first `fade` ms of the show, 1 → 0 over the last. */
const envelope = (t: number, fade = 400) => Math.max(0, Math.min(1, t / fade, (DEMO_MS - t) / fade));

type Snapshot = { color: THREE.Color; emissive: THREE.Color; intensity: number };

/**
 * Draws the stage into `host` and lets the viewer turn it by dragging sideways (and tilt it with a
 * mouse). Renders only when something changes, and every frame while the light show plays.
 */
export function mountStage(host: HTMLElement, { parts, width, height }: StageScene): MountedStage {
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

  const hemi = new THREE.HemisphereLight("#fff6e0", "#1a1408", 1.4);
  scene.add(hemi);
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

  // ── Light show ──
  // The rig's lights, by material: bars and moving-head lenses ("led"), and the par's red, green
  // and blue LEDs. Their look is saved so the show can put it back.
  const glowing = new Map<string, { material: THREE.MeshStandardMaterial; was: Snapshot }>();
  rig.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !["led", "red", "green", "blue", "signal"].includes(o.name)) return;
    const material = o.material as THREE.MeshStandardMaterial;
    glowing.set(o.name, {
      material,
      was: { color: material.color.clone(), emissive: material.emissive.clone(), intensity: material.emissiveIntensity },
    });
  });
  // A beam from each moving head's lens, pointing down towards the dance floor; only visible during the show.
  const heads = parts.filter((p) => p.kind === "moving");
  const beams = heads.map((p) => {
    const geometry = new THREE.ConeGeometry(BEAM_RADIUS, BEAM_LENGTH, 24, 1, true);
    geometry.translate(0, -BEAM_LENGTH / 2, 0); // apex at the pivot, opening downwards
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pivot = new THREE.Mesh(geometry, material);
    pivot.position.set(p.x + p.w / 2, p.y + p.h * 0.5 - p.w * 0.14, p.w * 0.26);
    pivot.visible = false;
    rig.add(pivot);
    return pivot;
  });
  const lamps = [hemi, key, rim, wash].map((light) => ({ light, was: light.intensity, colour: light.color.clone() }));

  const lightsAt = (t: number) => {
    const env = envelope(t);
    const beat = (t / 1000) * BEATS_PER_SECOND;
    // A soft kick on each beat that fades out before the next one.
    const pulse = 0.3 + 0.7 * Math.exp(-(beat % 1) * 3);
    const colour = (i: number) => SHOW_COLOURS[(Math.floor(beat / 2) + i) % SHOW_COLOURS.length];
    const tint = new THREE.Color();

    const bars = glowing.get("led");
    if (bars) {
      tint.copy(bars.was.color).lerp(colour(0), env);
      bars.material.color.copy(tint);
      bars.material.emissive.copy(tint);
      bars.material.emissiveIntensity = THREE.MathUtils.lerp(bars.was.intensity, 0.4 + 2.4 * pulse, env);
    }
    // The par's three LEDs chase each other round.
    (["red", "green", "blue"] as const).forEach((name, i) => {
      const led = glowing.get(name);
      if (!led) return;
      const chase = Math.max(0, Math.sin(t / 1000 * Math.PI * 2 * 0.8 - (i * Math.PI * 2) / 3));
      led.material.emissiveIntensity = THREE.MathUtils.lerp(led.was.intensity, 0.15 + 2.6 * chase, env);
    });
    const mixer = glowing.get("signal");
    if (mixer) mixer.material.emissiveIntensity = THREE.MathUtils.lerp(mixer.was.intensity, 0.3 + 2 * pulse, env);

    // Room lights down so the colours stand out; the wash on the floor takes the colour of the bars.
    for (const { light, was, colour: base } of lamps) {
      light.intensity = was * (1 - 0.7 * env);
      light.color.copy(base);
    }
    wash.intensity = THREE.MathUtils.lerp(lamps[3].was, 12 * pulse, env);
    wash.color.copy(lamps[3].colour).lerp(colour(0), env);

    beams.forEach((beam, i) => {
      const swing = t / 1000 * 1.3 + i * 1.9;
      beam.visible = env > 0;
      beam.rotation.z = Math.sin(swing) * 0.7;
      beam.rotation.x = -0.25 + Math.sin(swing * 0.7 + 1) * 0.35;
      const m = beam.material as THREE.MeshBasicMaterial;
      m.color.copy(colour(i + 1));
      m.opacity = 0.2 * env * (0.6 + 0.4 * pulse);
    });
  };

  const lightsOff = () => {
    for (const { material, was } of glowing.values()) {
      material.color.copy(was.color);
      material.emissive.copy(was.emissive);
      material.emissiveIntensity = was.intensity;
    }
    for (const { light, was, colour } of lamps) {
      light.intensity = was;
      light.color.copy(colour);
    }
    for (const beam of beams) beam.visible = false;
  };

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

  let frame = 0;
  const stopDemo = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lightsOff();
  };
  const demo = (onDone: () => void) => {
    if (frame) return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, now - start); // the first frame's timestamp can come before `start`
      if (t >= DEMO_MS) {
        stopDemo();
        render();
        onDone();
        return;
      }
      lightsAt(t);
      render();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  const dispose = () => {
    stopDemo();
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
  return { demo, dispose };
}
