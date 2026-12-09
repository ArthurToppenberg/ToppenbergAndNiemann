// How the smoke machine looks in 3D (see @app/truss/3d for the depth conventions).

import * as THREE from "three";
import { flat, type Parts } from "@app/render/3d";
import type { Model3D } from "@app/truss/3d";

/** Smoke machine on little feet: a box with a carry handle on top, a round nozzle at the front and a puff of haze. */
export const smokeMachine: Model3D = (parts: Parts, p) => {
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
