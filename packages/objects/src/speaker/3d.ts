// How the speakers look in 3D (see @app/truss/3d for the depth conventions).

import * as THREE from "three";
import { flat, type Parts, type Vec } from "@app/render/3d";
import { PROFILE } from "@app/truss";
import type { BuildContext, Model3D } from "@app/truss/3d";
import { centreZ } from "../mount";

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
export const speaker: Model3D = (parts: Parts, p, { onTruss }: BuildContext) => {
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
