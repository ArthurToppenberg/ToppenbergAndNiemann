// The Stairville's look in 3D (see @app/truss/3d for the depth conventions).

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Parts } from "@app/render/3d";
import { HALF } from "@app/truss";
import type { Model3D } from "@app/truss/3d";
import type { LightPart } from "../../types";
import { STAIRVILLE, stairville as fixture } from ".";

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

  // The LEDs, one lamp per emitter, so each can be switched on its own. Its LEDs are laid out round its middle.
  const perEmitter = columns / fixture.profile.emitters.length;
  const dome = new THREE.SphereGeometry(led / 2, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  for (const emitter of fixture.profile.emitters) {
    const [ex, ey, ez] = emitter.position;
    const domes = Array.from({ length: perEmitter * rows }, (_, i) => {
      const column = i % perEmitter;
      const row = Math.floor(i / perEmitter);
      return dome.clone().translate(ex + (column - (perEmitter - 1) / 2) * pitch, ey + (row - (rows - 1) / 2) * rowPitch, ez);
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
