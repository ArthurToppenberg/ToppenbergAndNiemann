// How each component looks in 3D: one builder per part kind. A builder adds geometry (in mm) to
// `parts` for one StagePart, using its front-view box (p.x, p.y, p.w, p.h) and, where it has one,
// its depth p.d. The engine (engine.ts) handles the scene, camera and lights.
//
// Depth conventions: truss is centred on z = 0 (from -HALF to HALF). `ctx.onTruss` is true when the
// part overlaps truss in the front view; such parts mount on the truss's front face (z from HALF).
// Free-standing parts are centred on z = 0. The DJ table stands behind the rig. Truss with a `z`
// (mm behind the front plane) is moved back by that much, and a "depth" run goes along z.

import * as THREE from "three";
import { CORNER_LEG, PROFILE, SUBWOOFER, TEE_STEM, type PartKind, type StagePart } from "@app/stage";
import { BRACE_R, CHORD_R, HALF, beam, flat, node, type Parts, type Vec } from "./geometry";

export type BuildContext = { onTruss: boolean };
export type Model3D = (parts: Parts, p: StagePart, ctx: BuildContext) => void;

const LIGHT_DEPTH = 90;
const TABLE_DEPTH = 700;
const TABLE_Z: [number, number] = [-HALF - 150 - TABLE_DEPTH, -HALF - 150];

/** Depth range of a part: on the truss's front face when mounted on it, otherwise centred. */
const depth = (d: number, onTruss: boolean): [number, number] => (onTruss ? [HALF + 4, HALF + 4 + d] : [-d / 2, d / 2]);

/** Front face of a truss part in model z: the front plane is at HALF, `p.z` moves it back. */
const front = (p: StagePart) => HALF - (p.z ?? 0);

const straight: Model3D = (parts, p) => {
  const d = p.d ?? PROFILE;
  const axis = d > Math.max(p.w, p.h) ? 2 : p.w > p.h ? 0 : 1;
  beam(parts, flat(p.x, p.x + p.w, p.y, p.y + p.h, front(p) - d, front(p)), axis);
};

/**
 * 2-way 90° corner, mitred: two straight legs (one along x, one up along y) that run into the
 * outer corner and meet on a 45° seam, the way the real piece is welded. Each chord stops where it
 * reaches the seam and joins the matching chord of the other leg, so the outer and inner chords form
 * Ls. The seam itself is framed by a diagonal on the front and back faces, with one brace across it;
 * the braces on those faces zigzag through the diagonal from one leg into the other.
 */
const corner: Model3D = (parts, p) => {
  // Local coordinates as in the 2D model: u from the outer side edge, v up from the floor, and z
  // across the profile from its centre. A depthwise corner turns this on its side: u runs back from
  // the front face (from the back face when mirrored), and z runs across in x.
  const Y = (v: number) => p.y + (p.flip ? CORNER_LEG - v : v);
  const zFront = front(p);
  const at = (u: number, v: number, z: number): Vec =>
    p.depthwise
      ? [p.x + HALF + z, Y(v), p.mirror ? zFront - CORNER_LEG + u : zFront - u]
      : [p.mirror ? p.x + CORNER_LEG - u : p.x + u, Y(v), zFront - HALF + z];
  const lo = CHORD_R;
  const hi = PROFILE - CHORD_R;
  const e = HALF - CHORD_R;

  // Each leg: a point on it by its offset across the leg (`a`), distance along it and depth.
  const legs = [(a: number, along: number, z: number) => at(along, a, z), (a: number, along: number, z: number) => at(a, along, z)];
  // The four chords in cross-section (offset across, depth), in order round the profile. A chord at
  // offset `a` starts on the seam, at distance `a` along the leg.
  const chords: [number, number][] = [
    [lo, -e],
    [hi, -e],
    [hi, e],
    [lo, e],
  ];
  const n = Math.max(2, Math.round((CORNER_LEG - HALF) / PROFILE));
  legs.forEach((pt, leg) => {
    for (const [a, z] of chords) parts.tube("steel", pt(a, a, z), pt(a, CORNER_LEG, z), CHORD_R);
    chords.forEach((c, face) => {
      const d = chords[(face + 1) % 4];
      const on = ([a, z]: [number, number], k: number) => pt(a, a + ((CORNER_LEG - a) * k) / n, z);
      // Where the zigzag starts at the seam. On the front and back faces it runs on through the seam
      // diagonal, the same on both: the horizontal leg's into its outer end, the vertical leg's out of its
      // inner end. Started from the same end, they would fan out of one point with the diagonal.
      let first = face % 2 === 0 ? c : d;
      if (c[1] === d[1]) first = (leg === 0) === (c[0] === lo) ? c : d;
      const second = first === c ? d : c;
      for (let i = 0; i < n; i++) {
        const [from, to] = i % 2 === 0 ? [first, second] : [second, first];
        parts.tube("steel", on(from, i), on(to, i + 1), BRACE_R, 6);
      }
    });
  });

  // The seam: diagonals on the front and back faces, depth members at both ends, one cross brace.
  for (const z of [-e, e]) parts.tube("steel", at(lo, lo, z), at(hi, hi, z), BRACE_R * 1.6, 8);
  for (const k of [lo, hi]) parts.tube("steel", at(k, k, -e), at(k, k, e), BRACE_R * 1.6, 8);
  parts.tube("steel", at(lo, lo, -e), at(hi, hi, e), BRACE_R, 6);
};

/** 3-way T junction: the run, plus a short stem pointing back, away from the viewer. */
const tee: Model3D = (parts, p) => {
  beam(parts, flat(p.x, p.x + p.w, p.y, p.y + p.h), 0);
  const cx = p.x + p.w / 2;
  beam(parts, flat(cx - HALF, cx + HALF, p.y, p.y + p.h, -HALF - TEE_STEM, -HALF), 2);
};

/** LED bar (euro light, Stairville): a dark body with its segments glowing on the front. */
const lightBar: Model3D = (parts, p, { onTruss }) => {
  const [z0, z1] = depth(LIGHT_DEPTH, onTruss);
  parts.box("body", flat(p.x, p.x + p.w, p.y, p.y + p.h, z0, z1));
  const horizontal = p.w > p.h;
  const len = horizontal ? p.w : p.h;
  const thick = horizontal ? p.h : p.w;
  const segments = p.segments ?? 1;
  for (let i = 0; i < segments; i++) {
    const a = (len * i) / segments + 12;
    const b = (len * (i + 1)) / segments - 12;
    const inset = thick * 0.22;
    // Each segment is a lamp of its own, so the light show can switch them one by one.
    parts.lampBox(
      "led",
      horizontal
        ? flat(p.x + a, p.x + b, p.y + inset, p.y + p.h - inset, z1, z1 + 4)
        : flat(p.x + inset, p.x + p.w - inset, p.y + a, p.y + b, z1, z1 + 4),
      p.id,
    );
  }
};

/** Moving head hung upside down: clamp, base, yoke arms and a round head with a glowing lens. */
const movingHead: Model3D = (parts, p) => {
  const cx = p.x + p.w / 2;
  const top = p.y + p.h;
  const d = p.w * 0.6;
  parts.box("body", flat(cx - p.w * 0.3, cx + p.w * 0.3, top - p.h * 0.1, top, -d / 2, d / 2));
  parts.box("body", flat(cx - p.w * 0.22, cx + p.w * 0.22, top - p.h * 0.24, top - p.h * 0.1, -d / 2, d / 2));
  const arm = p.w * 0.14;
  for (const x of [p.x, p.x + p.w - arm]) {
    parts.box("body", flat(x, x + arm, top - p.h * 0.74, top - p.h * 0.24, -arm / 2, arm / 2));
  }
  const headY = top - p.h * 0.5;
  const head = new THREE.SphereGeometry(p.w * 0.32, 20, 14);
  head.translate(cx, headY, 0);
  parts.add("body", head);
  // Lens tilted down towards the dance floor.
  const lens = new THREE.CylinderGeometry(p.w * 0.2, p.w * 0.2, 12, 20);
  lens.rotateX(Math.PI / 2 - 0.5);
  lens.translate(cx, headY - p.w * 0.14, p.w * 0.26);
  parts.lamp("led", lens, p.id);
};

/** DJ table behind the rig, with two decks and a mixer on top. */
const table: Model3D = (parts, p) => {
  const [z0, z1] = TABLE_Z;
  const top = p.y + p.h;
  const slab = 45;
  parts.box("table", flat(p.x, p.x + p.w, top - slab, top, z0, z1));
  const leg = 40;
  const inset = 60;
  for (const x of [p.x + inset, p.x + p.w - inset - leg]) {
    for (const z of [z0 + inset, z1 - inset - leg]) parts.box("table", flat(x, x + leg, p.y, top - slab, z, z + leg));
  }
  const gear = 130;
  const gz0 = z0 + 150;
  const gz1 = z1 - 120;
  for (const k of [0.1, 0.66]) {
    const x0 = p.x + p.w * k;
    const x1 = x0 + p.w * 0.24;
    parts.box("body", flat(x0, x1, top, top + 60, gz0, gz1));
    const platter = new THREE.CylinderGeometry(p.w * 0.09, p.w * 0.09, 12, 28);
    platter.translate((x0 + x1) / 2, top + 66, (gz0 + gz1) / 2);
    parts.add("platter", platter);
  }
  const mx0 = p.x + p.w * 0.38;
  const mx1 = p.x + p.w * 0.62;
  parts.box("body", flat(mx0, mx1, top, top + gear * 0.6, gz0, gz1));
  parts.box("signal", flat(mx0 + 40, mx1 - 40, top + gear * 0.6, top + gear * 0.6 + 6, gz0 + 40, gz0 + 120));
};

// ── Rigging and effects ──

/** 4-way junction (Nixpro): a 290 mm truss cube in the middle with a 105 mm arm out to each side. */
const cross: Model3D = (parts: Parts, p: StagePart) => {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const arm = (p.w - PROFILE) / 2;
  beam(parts, flat(p.x, p.x + arm, cy - HALF, cy + HALF), 0);
  beam(parts, flat(p.x + p.w - arm, p.x + p.w, cy - HALF, cy + HALF), 0);
  beam(parts, flat(cx - HALF, cx + HALF, p.y, p.y + arm), 1);
  beam(parts, flat(cx - HALF, cx + HALF, p.y + p.h - arm, p.y + p.h), 1);
  node(parts, [cx, cy, 0]);
};

/** Slim round LED par hanging in a U-shaped yoke with a clamp on top, three coloured LEDs on the lens. */
const ledPar: Model3D = (parts: Parts, p: StagePart, { onTruss }: BuildContext) => {
  const cx = p.x + p.w / 2;
  const top = p.y + p.h;
  const [z0, z1] = depth(p.d ?? 110, onTruss);
  const zm = (z0 + z1) / 2;
  const r = 86;
  const cy = p.y + r + 6;
  // Housing, rim and lens face (the lens is the +z end).
  parts.disc("body", [cx, cy, z0 + 48], r, 96);
  parts.disc("cone", [cx, cy, z1 - 10], r - 8, 20);
  const led = r * 0.44;
  const leds = [
    ["red", 150],
    ["green", 30],
    ["blue", 270],
  ] as const;
  for (const [material, deg] of leds) {
    const a = (deg * Math.PI) / 180;
    const lamp = new THREE.CylinderGeometry(21, 21, 4, 20);
    lamp.rotateX(Math.PI / 2);
    lamp.translate(cx + Math.cos(a) * led, cy + Math.sin(a) * led, z1);
    parts.lamp(material, lamp, p.id);
  }
  // Yoke: two side arms joined by a bar over the top, with a pivot knob on each side.
  const arm = 10;
  const bar = 14;
  const barY = top - 44;
  for (const x0 of [p.x, p.x + p.w - arm]) {
    parts.box("body", flat(x0, x0 + arm, cy - 34, barY + bar, zm - 14, zm + 14));
  }
  parts.box("body", flat(p.x, p.x + p.w, barY, barY + bar, zm - 14, zm + 14));
  parts.tube("steel", [p.x + arm, cy, zm], [cx - r, cy, zm], 14, 12);
  parts.tube("steel", [cx + r, cy, zm], [p.x + p.w - arm, cy, zm], 14, 12);
  // Clamp: a block on the bar, a bolt and a knob; it reaches back to the truss when mounted on one.
  const back = onTruss ? HALF : zm - 18;
  parts.box("plate", flat(cx - 30, cx + 30, barY + bar, top - 8, back, zm + 18));
  parts.tube("steel", [cx, top - 8, zm], [cx, top, zm], 9, 10);
  parts.disc("plate", [cx, top - 2, zm], 20, 4, 16);
};

/** Smoke machine on little feet: a box with a carry handle on top, a round nozzle at the front and a puff of haze. */
const smokeMachine: Model3D = (parts: Parts, p: StagePart) => {
  const cx = p.x + p.w / 2;
  const d = p.d ?? 480;
  const front = d / 2;
  const foot = 14;
  const handle = 36;
  const bodyTop = p.y + p.h - handle;
  parts.box("body", flat(p.x, p.x + p.w, p.y + foot, bodyTop, -d / 2, front));
  for (const x0 of [p.x + 20, p.x + p.w - 20 - 40]) {
    for (const z0 of [-d / 2 + 30, front - 30 - 60]) parts.box("grille", flat(x0, x0 + 40, p.y, p.y + foot, z0, z0 + 60));
  }
  // Carry handle along the length of the lid.
  const hy = p.y + p.h - 10;
  for (const z of [-90, 90]) parts.tube("plate", [cx, bodyTop, z], [cx, hy, z], 9, 8);
  parts.tube("plate", [cx, hy, -99], [cx, hy, 99], 10, 8);
  // Nozzle on the front, with a dark opening.
  const ny = p.y + foot + (bodyTop - p.y - foot) * 0.5;
  parts.disc("plate", [cx, ny, front + 11], 40, 22, 24);
  parts.disc("cone", [cx, ny, front + 23], 28, 4, 24);
  // Haze drifting away from the nozzle.
  const puffs: [number, number, number, number][] = [
    [0, 5, 100, 42],
    [14, 30, 210, 66],
    [-18, 62, 340, 92],
  ];
  for (const [dx, dy, dz, pr] of puffs) {
    const g = new THREE.SphereGeometry(pr, 16, 12);
    g.translate(cx + dx, ny + dy, front + dz);
    parts.add("haze", g);
  }
};

// ── Sound ──

/** Centre of a free-standing part's depth range, or of its slot on the truss's front face. */
const centreZ = (d: number, onTruss: boolean) => (onTruss ? HALF + 4 + d / 2 : 0);

/** Rounded rectangle outline centred on the origin. */
function roundRect(w: number, h: number, r: number): THREE.Shape {
  const x = w / 2;
  const y = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

/** Round driver facing +z: dark cone with ridges, a surround ring and a domed dust cap. */
function driver(parts: Parts, [cx, cy, z]: Vec, r: number) {
  parts.disc("cone", [cx, cy, z - 0.5], r * 0.9, 3, 32);
  for (const k of [0.78, 0.56]) {
    const ridge = new THREE.TorusGeometry(r * k, r * 0.015, 5, 32);
    ridge.translate(cx, cy, z + 1.5);
    parts.add("grille", ridge);
  }
  const surround = new THREE.TorusGeometry(r * 0.92, r * 0.08, 8, 32);
  surround.translate(cx, cy, z - r * 0.02);
  parts.add("body", surround);
  const cap = new THREE.SphereGeometry(r * 0.26, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.rotateX(Math.PI / 2);
  cap.scale(1, 1, 0.45);
  cap.translate(cx, cy, z);
  parts.add("grille", cap);
}

/** JBL EON710 / EON712: bevelled trapezoid cabinet, front grille with horn, woofer and LED, top handle. */
const speaker: Model3D = (parts: Parts, p: StagePart, { onTruss }: BuildContext) => {
  const d = p.d ?? PROFILE;
  const zc = centreZ(d, onTruss);
  const cx = p.x + p.w / 2;
  const top = p.y + p.h;
  const bevel = 10;
  const front = zc + d / 2 - 6; // the grille stands 6 mm proud of the cabinet front
  const back = zc - d / 2;
  const bodyTop = top - 16;

  // Cabinet: a trapezoid in plan (wide front, narrower back) extruded upwards with rounded edges.
  const half = p.w / 2 - bevel;
  const backHalf = p.w * 0.32 - bevel;
  const plan = new THREE.Shape();
  plan.moveTo(cx - half, -(front - bevel));
  plan.lineTo(cx + half, -(front - bevel));
  plan.lineTo(cx + backHalf, -(back + bevel));
  plan.lineTo(cx - backHalf, -(back + bevel));
  plan.closePath();
  const cabinet = new THREE.ExtrudeGeometry(plan, {
    depth: bodyTop - p.y - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  });
  cabinet.rotateX(-Math.PI / 2); // extrusion runs up y; plan y becomes -z
  cabinet.translate(0, p.y + bevel, 0);
  parts.add("body", cabinet);

  // Top handle: a raised bar with a dark grip slot in its front.
  const hw = p.w * 0.2;
  parts.box("body", flat(cx - hw, cx + hw, bodyTop - 2, top, zc - 30, zc + 30));
  parts.box("cone", flat(cx - hw * 0.7, cx + hw * 0.7, top - 11, top - 5, zc + 29, zc + 31));

  // Front grille, with the horn above and the woofer below.
  const gz = front + 3;
  parts.box("grille", flat(p.x + 16, p.x + p.w - 16, p.y + 22, bodyTop - 14, front - 2, gz));
  const hornY = p.y + p.h * 0.78;
  const hornShape = roundRect(p.w * 0.62, p.h * 0.2, 14);
  const horn = new THREE.ExtrudeGeometry(hornShape, { depth: 2, bevelEnabled: false });
  horn.translate(cx, hornY, gz - 1);
  parts.add("cone", horn);
  parts.disc("grille", [cx, hornY, gz + 1], p.w * 0.07, 2, 20);
  driver(parts, [cx, p.y + p.h * 0.36, gz], p.w * 0.38);

  // Status LED near the bottom edge.
  parts.box("signal", flat(cx - p.w * 0.03, cx + p.w * 0.03, p.y + p.h * 0.05, p.y + p.h * 0.05 + 8, gz, gz + 2));
};

/**
 * Cubo 18 hybrid subwoofer: a plain box of 18 mm panels. The front is closed above and open below
 * (the mouth), with the driver's basket and magnet showing inside; a handle slot in each side.
 */
const subwoofer: Model3D = (parts: Parts, p: StagePart, { onTruss }: BuildContext) => {
  const d = p.d ?? PROFILE;
  const zc = centreZ(d, onTruss);
  const z0 = zc - d / 2;
  const z1 = zc + d / 2;
  const top = p.y + p.h;
  const t = SUBWOOFER.wall;
  const cx = p.x + p.w / 2;

  // Sides, top, bottom, back, and the closed upper front panel above the mouth.
  parts.box("body", flat(p.x, p.x + t, p.y, top, z0, z1));
  parts.box("body", flat(p.x + p.w - t, p.x + p.w, p.y, top, z0, z1));
  parts.box("body", flat(p.x + t, p.x + p.w - t, top - t, top, z0, z1));
  parts.box("body", flat(p.x + t, p.x + p.w - t, p.y, p.y + SUBWOOFER.mouthBottom, z0, z1));
  parts.box("body", flat(p.x + t, p.x + p.w - t, p.y + t, top - t, z0, z0 + t));
  parts.box("body", flat(p.x + t, p.x + p.w - t, p.y + SUBWOOFER.mouthTop, top - t, z1 - t, z1));

  // Inside the mouth: the driver's basket (wide end back) and its magnet, a little way in.
  const cy = p.y + (SUBWOOFER.mouthBottom + SUBWOOFER.mouthTop) / 2 + 20;
  const basket = new THREE.CylinderGeometry(170, 95, 150, 32);
  basket.rotateX(-Math.PI / 2);
  basket.translate(cx, cy, z1 - 330);
  parts.add("cone", basket);
  const magnet = new THREE.CylinderGeometry(95, 95, 90, 24);
  magnet.rotateX(Math.PI / 2);
  magnet.translate(cx, cy, z1 - 210);
  parts.add("plate", magnet);

  // Recessed handle slots, high up near the front of each side.
  for (const x of [p.x - 1, p.x + p.w - 4]) {
    parts.box("cone", flat(x, x + 5, p.y + 440, p.y + 500, z1 - 230, z1 - 60));
  }
};

/** Every part kind's 3D model. */
export const models: Record<PartKind, Model3D> = {
  straight,
  corner,
  tee,
  cross,
  euro: lightBar,
  stairville: lightBar,
  moving: movingHead,
  par: ledPar,
  smoke: smokeMachine,
  speaker,
  subwoofer,
  table,
};
