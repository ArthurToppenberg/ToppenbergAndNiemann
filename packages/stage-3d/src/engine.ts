// 3D rendering engine: builds a three.js scene of a stage model (@app/stage) and mounts it in an
// element. How each piece looks lives in models.ts; this file adds the floor, lighting and camera,
// and lets the viewer turn the stage.
//
// Loaded on demand by <Stage3D> (index.tsx), so three.js is only downloaded when a stage scrolls into view.
// The stage can also play a short light show (`demo`): five effects in a row, each lasting a second,
// shown on the bars, the par LEDs and the moving heads' beams.

import * as THREE from "three";
import { PROFILE, TRUSS_KINDS, type StagePart } from "@app/stage";
import { HALF, Parts, type LampMaterial } from "./geometry";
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

/** The effects of the light show, in the order they play. */
const DEMO_EFFECTS = ["random-rgb", "random-white", "sweep", "up-down", "strobe"] as const;
type DemoEffect = (typeof DEMO_EFFECTS)[number];

export type MountedStage = {
  /** Plays the light show once, then calls `onDone`. Does nothing if it is already playing. */
  demo: (onDone: () => void) => void;
  /** Tears everything down. A show still playing stops without calling `onDone`. */
  dispose: () => void;
};

/** How long each effect lasts, and so the whole show (5 s each, 25 s in all). */
const EFFECT_MS = 5000;
export const DEMO_MS = EFFECT_MS * DEMO_EFFECTS.length;
/** How many times a second the random effects pick new emitters and colours. */
const RANDOM_STEPS = 5;
/** How many emitters are lit at once in the random effects. */
const RANDOM_ACTIVE = 3;
/** Seconds for the sweep and the up-down to run to the far end and back. */
const SWEEP_SECONDS = 2;
/** Flashes per second of the strobe. Three is the most that is safe for people sensitive to flashing. */
const STROBE_HZ = 3;
const PINK = new THREE.Color("#ff2d6f");
const BLUE = new THREE.Color("#2d8cff");
const WHITE = new THREE.Color("#ffffff");
const BEAM_LENGTH = 4800;
const BEAM_RADIUS = 650;

/** A repeatable random number in [0, 1) for two integers, so an effect needs no state between frames. */
const random = (a: number, b: number): number => {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};

/** 0 → 1 → 0 as x runs from 0 to 2. */
const pingPong = (x: number) => 1 - Math.abs((((x % 2) + 2) % 2) - 1);

/** A soft band of light centred on `centre` that falls off over `width`: 1 in the middle, near 0 outside. */
const band = (at: number, centre: number, width: number) => Math.exp(-(((at - centre) / width) ** 2));

/** 0 → 1 at the start of the show and 1 → 0 over its last `fade` ms. The lamps go dark almost at once; the room dims more gently. */
const envelope = (t: number, rise = 80, fade = 250) => Math.max(0, Math.min(1, t / rise, (DEMO_MS - t) / fade));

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
  // The lamps (LED bar segments, par LEDs, moving-head lenses), each placed by where it sits on the rig:
  // `x` and `y` run from 0 to 1 over all the lamps. Their look is saved so the show can put it back.
  type Lamp = {
    material: THREE.MeshStandardMaterial;
    was: Snapshot;
    /** Where it sits on the rig, 0 to 1: x from left to right, y from the lowest lamp to the highest. */
    x: number;
    y: number;
    /** A number of its own, and one shared by the lamps of the same fixture. */
    id: number;
    group: number;
    kind: LampMaterial;
  };
  const lamps: Lamp[] = [];
  const fixtures = new Map<string, number>();
  let mixer: { material: THREE.MeshStandardMaterial; was: Snapshot } | undefined;
  const snapshot = (m: THREE.MeshStandardMaterial): Snapshot => ({
    color: m.color.clone(),
    emissive: m.emissive.clone(),
    intensity: m.emissiveIntensity,
  });
  const centres: { x: number; y: number }[] = [];
  rig.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const material = o.material as THREE.MeshStandardMaterial;
    if (o.name === "signal") mixer = { material, was: snapshot(material) };
    if (o.name !== "lamp") return;
    o.geometry.computeBoundingBox();
    const c = o.geometry.boundingBox!.getCenter(new THREE.Vector3());
    const fixture = String(o.userData.fixture);
    if (!fixtures.has(fixture)) fixtures.set(fixture, fixtures.size);
    centres.push({ x: c.x, y: c.y });
    lamps.push({ material, was: snapshot(material), x: c.x, y: c.y, id: lamps.length, group: fixtures.get(fixture)!, kind: o.userData.material });
  });
  const span = (key: "x" | "y") => {
    const values = centres.map((c) => c[key]);
    return [Math.min(...values), Math.max(...values)] as const;
  };
  const [x0, x1] = span("x");
  const [y0, y1] = span("y");
  for (const lamp of lamps) {
    lamp.x = x1 > x0 ? (lamp.x - x0) / (x1 - x0) : 0.5;
    lamp.y = y1 > y0 ? (lamp.y - y0) / (y1 - y0) : 0.5;
  }
  // A beam from each moving head's lens, pointing down towards the dance floor; only visible during the show.
  const heads = parts.filter((p) => p.kind === "moving");
  // The lens lamp of each head, so a beam can follow it in the random effects.
  const lensOf = heads.map((p) => lamps.find((l) => l.group === fixtures.get(p.id)));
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
  const room = [hemi, key, rim, wash].map((light) => ({ light, was: light.intensity, colour: light.color.clone() }));
  const washWas = room[3];

  /** Which effect plays at time `t`, and how far through it we are (0 to 1). */
  const effectAt = (t: number) => {
    const index = Math.min(DEMO_EFFECTS.length - 1, Math.floor(t / EFFECT_MS));
    return { index, effect: DEMO_EFFECTS[index], seconds: Math.min(EFFECT_MS, t - index * EFFECT_MS) / 1000 };
  };

  let litCache: { step: number; set: Set<number> } | undefined;

  const lightsAt = (t: number) => {
    const env = envelope(t);
    const { index, effect, seconds } = effectAt(t);
    // The random effects change at fixed steps; each step gets its own random numbers.
    const step = index * 1000 + Math.floor(seconds * RANDOM_STEPS);
    // In the random effects only a few emitters are lit at a time; every step picks new ones. An emitter
    // is one bar segment or one moving head's lens, and a par's three LEDs count as one in the white effect.
    const emitterOf = (lamp: Lamp) => (effect === "random-white" && lamp.kind !== "led" ? 1e6 + lamp.group : lamp.id);
    let active: Set<number> | undefined;
    if (effect === "random-rgb" || effect === "random-white") {
      if (litCache?.step !== step) {
        const emitters = [...new Set(lamps.map(emitterOf))].sort((a, b) => random(a, step + 7) - random(b, step + 7));
        litCache = { step, set: new Set(emitters.slice(0, RANDOM_ACTIVE)) };
      }
      active = litCache.set;
    }
    // The strobe: on for the first third of each cycle.
    const flash = (seconds * STROBE_HZ) % 1 < 0.35;
    // A band running from one end to the other and back: 1 → 0 → 1 (right to left, top to bottom).
    const run = 1 - pingPong((seconds * 2) / SWEEP_SECONDS);
    const tint = new THREE.Color();
    // The colour and brightness of the wash on the floor, which follows the effect.
    const washTint = new THREE.Color();
    let washLevel = 6;

    switch (effect) {
      case "random-rgb":
        washTint.setHSL(random(step, 999), 1, 0.55);
        washLevel = 10;
        break;
      case "random-white":
        washTint.copy(WHITE);
        washLevel = 4 + 8 * random(step, 998);
        break;
      case "sweep":
        washTint.copy(PINK);
        washLevel = 10;
        break;
      case "up-down":
        washTint.copy(BLUE);
        washLevel = 10;
        break;
      case "strobe":
        washTint.copy(WHITE);
        washLevel = flash ? 16 : 0.5;
        break;
    }

    // An unlit lamp is black: its colour is scaled down with its brightness, down to nothing.
    for (const lamp of lamps) {
      let intensity: number;
      switch (effect) {
        case "random-rgb":
          // The lit ones each pick a colour of their own; a par's LED keeps its own colour.
          if (lamp.kind === "led") tint.setHSL(random(lamp.id, step), 1, 0.55);
          else tint.copy(lamp.was.color);
          intensity = active!.has(emitterOf(lamp)) ? 2.6 : 0;
          break;
        case "random-white":
          // A par's three LEDs go white together.
          tint.copy(WHITE);
          intensity = active!.has(emitterOf(lamp)) ? 1.8 + 1.4 * random(emitterOf(lamp), step) : 0;
          break;
        case "sweep":
          tint.copy(PINK);
          intensity = 3 * band(lamp.x, run, 0.16);
          break;
        case "up-down":
          tint.copy(BLUE);
          intensity = 3 * band(lamp.y, run, 0.16);
          break;
        case "strobe":
          tint.copy(WHITE);
          intensity = flash ? 3.2 : 0;
          break;
      }
      const lit = tint.multiplyScalar(Math.min(1, intensity));
      lamp.material.color.copy(lamp.was.color).lerp(lit, env);
      lamp.material.emissive.copy(lamp.material.color);
      lamp.material.emissiveIntensity = THREE.MathUtils.lerp(lamp.was.intensity, Math.max(1, intensity), env);
    }
    if (mixer) {
      mixer.material.emissiveIntensity = THREE.MathUtils.lerp(mixer.was.intensity, effect === "strobe" ? (flash ? 3 : 0.2) : 1.6, env);
    }

    // Room lights down so the effects stand out.
    for (const { light, was, colour } of room) {
      light.intensity = was * (1 - 0.7 * env);
      light.color.copy(colour);
    }
    wash.intensity = THREE.MathUtils.lerp(washWas.was, washLevel, env);
    wash.color.copy(washWas.colour).lerp(washTint, env);

    // The moving heads follow along: they jump about on the random effects, sweep with the sweep,
    // nod with the up-down and point straight down for the strobe.
    beams.forEach((beam, i) => {
      let swing = 0;
      let nod = -0.25;
      let opacity = 0.2;
      const m = beam.material as THREE.MeshBasicMaterial;
      switch (effect) {
        case "random-rgb":
        case "random-white":
          swing = (random(i, step) * 2 - 1) * 0.7;
          nod = -0.25 + (random(i + 50, step) * 2 - 1) * 0.4;
          m.color.copy(effect === "random-rgb" ? tint.setHSL(random(i + 7, step), 1, 0.55) : WHITE);
          // Only a head whose lens is among the lit emitters throws a beam.
          if (!active!.has(emitterOf(lensOf[i]!))) opacity = 0;
          break;
        case "sweep":
          swing = (run * 2 - 1) * 0.75;
          m.color.copy(PINK);
          break;
        case "up-down":
          nod = -0.6 + run * 0.9;
          m.color.copy(BLUE);
          break;
        case "strobe":
          m.color.copy(WHITE);
          opacity = flash ? 0.35 : 0;
          break;
      }
      beam.visible = env > 0;
      beam.rotation.z = swing;
      beam.rotation.x = nod;
      m.opacity = opacity * env;
    });
  };

  const lightsOff = () => {
    for (const { material, was } of [...lamps, ...(mixer ? [mixer] : [])]) {
      material.color.copy(was.color);
      material.emissive.copy(was.emissive);
      material.emissiveIntensity = was.intensity;
    }
    for (const { light, was, colour } of room) {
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
    // Dark from the first moment, not from the first frame.
    lightsAt(0);
    render();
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
