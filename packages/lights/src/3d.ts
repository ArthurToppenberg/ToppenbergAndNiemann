// How each light looks in 3D (see @app/truss/3d for the depth conventions).

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { flat, type Parts } from "@app/render/3d";
import { HALF } from "@app/truss";
import type { BuildContext, Model3D } from "@app/truss/3d";
import { STAIRVILLE, type LightPart } from "./index";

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

/**
 * Stairville LED Bar 240/8: the housing with its end caps, 240 domed LEDs, the connectors and display on
 * top, and a bracket on a knob at each end, reaching back. The LEDs face the viewer, power out and DMX are
 * to the left. Built lying along x around its own middle, then stood up and moved into place.
 */
export const stairville: Model3D<LightPart> = (parts, p, { onTruss }) => {
  const { length, body, height, depth, foot, reach, columns, rows, pitch, rowPitch, led } = STAIRVILLE;
  const half = body / 2;
  const h = height / 2;
  const d = depth / 2;
  const cap = 12;
  const z = onTruss ? HALF + reach : 0;

  const place = (g: THREE.BufferGeometry) => {
    if (p.h > p.w) g.rotateZ(Math.PI / 2);
    return g.translate(p.x + p.w / 2, p.y + p.h / 2, z);
  };
  const block = (material: Parameters<Parts["add"]>[0], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    parts.add(material, place(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
  /** A round part of radius `r` standing `t` out of the top face, `x` along the bar. */
  const onTop = (material: Parameters<Parts["add"]>[0], x: number, r: number, t: number, at = 0) =>
    parts.add(material, place(new THREE.CylinderGeometry(r, r, t, 16).translate(x, h + t / 2, at)));

  // Housing: the back, a lip above and below the LEDs, the board behind them and an end cap at each end.
  const board = d - 12;
  block("body", -half + cap, half - cap, -h, h, -d, board);
  for (const side of [-1, 1]) {
    const y0 = side < 0 ? -h : h - 8;
    block("body", -half + cap, half - cap, y0, y0 + 8, board, d);
    block("body", side < 0 ? -half : half - cap, side < 0 ? -half + cap : half, -h, h, -d, d);
  }
  block("cone", -half + cap, half - cap, -h + 8, h - 8, board, board + 1);
  // Cooling ribs along the top, at the front.
  for (const at of [d - 15, d - 10, d - 5]) block("body", -half + cap, half - cap, h, h + 2, at - 1.5, at + 1.5);

  // The LEDs, one lamp per segment, so each can be switched on its own.
  const segments = p.segments ?? 8;
  const perSegment = columns / segments;
  const dome = new THREE.SphereGeometry(led / 2, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  for (let segment = 0; segment < segments; segment++) {
    const domes = Array.from({ length: perSegment * rows }, (_, i) => {
      const column = segment * perSegment + (i % perSegment);
      const row = Math.floor(i / perSegment);
      return dome.clone().translate((column - (columns - 1) / 2) * pitch, (row - (rows - 1) / 2) * rowPitch, board + 1);
    });
    parts.lamp("led", place(mergeGeometries(domes)), p.id);
    domes.forEach((g) => g.dispose());
  }
  dome.dispose();

  // On top, placed as on the manual's p. 21: power in, fuse, display and four buttons, DMX in and out, power out.
  block("grille", 432, 468, h, h + 3, -20, 8);
  onTop("knob", 416, 4, 4, -6);
  block("screen", 45, 77, h, h + 2, -7, 7);
  for (const x of [43, 55, 68, 79]) onTop("knob", x, 3.5, 4, -15);
  for (const x of [-350, -382]) {
    onTop("knob", x, 13, 2, -6);
    onTop("cone", x, 10, 3, -6);
  }
  block("grille", -471, -431, h, h + 3, -18, 6);

  // Brackets: a tapered plate with an opening, a foot bent outwards, and the knob that locks the tilt.
  for (const side of [-1, 1]) {
    const plate = new THREE.Shape();
    plate.moveTo(0, -22).lineTo(0, 22).lineTo(reach, foot / 2).lineTo(reach, -foot / 2).closePath();
    const opening = new THREE.Path();
    opening.moveTo(40, -9).lineTo(40, 9).lineTo(reach - 18, 22).lineTo(reach - 18, -22).closePath();
    plate.holes.push(opening);
    // Drawn in x and y with x pointing back; turned so that x becomes -z and the thickness runs along the bar.
    const arm = new THREE.ExtrudeGeometry(plate, { depth: 3, bevelEnabled: false }).rotateY(Math.PI / 2);
    parts.add("body", place(arm.translate(side < 0 ? -half - 3 : half, 0, 0)));
    const [x0, x1] = [half, length / 2].map((v) => v * side).sort((a, b) => a - b);
    block("body", x0, x1, -foot / 2, foot / 2, -reach, -reach + 3);
    const knob = new THREE.CylinderGeometry(19, 19, length / 2 - half - 3, 6).rotateZ(Math.PI / 2);
    parts.add("grille", place(knob.translate(side * ((half + 3 + length / 2) / 2), 0, 0)));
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
