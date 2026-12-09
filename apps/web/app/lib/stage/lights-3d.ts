// How the website's lights look in 3D: the euro lights, the moving head and the flat par (see @app/truss/3d for
// the depth conventions). The Stairville's look is its fixture's, in @app/fixtures/3d.

import * as THREE from "three";
import { flat, type Parts } from "@app/render/3d";
import { HALF } from "@app/truss";
import type { BuildContext, Model3D } from "@app/truss/3d";
import type { LightPart } from "@app/fixtures";

const LIGHT_DEPTH = 90;

/** Depth range of a part: on the truss's front face when mounted on it, otherwise centred. */
const depth = (d: number, onTruss: boolean): [number, number] => (onTruss ? [HALF + 4, HALF + 4 + d] : [-d / 2, d / 2]);

/** LED bar (euro light): a dark body with its segments glowing on the front. */
export const lightBar: Model3D<LightPart> = (parts, p, { onTruss }) => {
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
export const movingHead: Model3D = (parts, p) => {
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

// ── Rigging and effects ──

/** Slim round LED par hanging in a U-shaped yoke with a clamp on top, three coloured LEDs on the lens. */
export const ledPar: Model3D = (parts: Parts, p, { onTruss }: BuildContext) => {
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
