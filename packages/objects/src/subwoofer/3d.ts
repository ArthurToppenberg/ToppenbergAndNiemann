// How the subwoofer looks in 3D (see @app/truss/3d for the depth conventions).

import * as THREE from "three";
import { flat, type Parts } from "@app/render/3d";
import { PROFILE } from "@app/truss";
import type { BuildContext, Model3D } from "@app/truss/3d";
import { centreZ } from "../mount";
import { SUBWOOFER } from ".";

/**
 * Cubo 18 hybrid subwoofer: a plain box of 18 mm panels. The front is closed above and open below
 * (the mouth), with the driver's basket and magnet showing inside; a handle slot in each side.
 */
export const subwoofer: Model3D = (parts: Parts, p, { onTruss }: BuildContext) => {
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
