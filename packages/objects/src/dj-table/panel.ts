// Builds a piece of DJ gear from the top-panel drawing in its operating instructions, which is to
// scale on both axes: positions are read off the drawing in pixels and turned into mm here. Heights
// are in mm above the table top.

import * as THREE from "three";
import { flat, type MaterialName, type Parts, type Vec } from "@app/render/3d";

/** Where a unit stands: the middle of its width, the surface under it and its front (DJ's) edge. */
export type Place = { x: number; y: number; z: number };

/** The drawing, rendered from the manual at 2.2×: the pixels of the unit's left and front edges, and pixels per mm. */
export type Drawing = { left: number; front: number; scale: number };

/**
 * The unit's own coordinates are u (mm from its left edge, as the DJ sees it) and v (mm from its front
 * edge, away from the DJ). The DJ faces +z, so u runs towards -x and v towards +z.
 */
export function panel(parts: Parts, place: Place, width: number, drawing: Drawing) {
  const u = (px: number) => (px - drawing.left) / drawing.scale;
  const v = (py: number) => (drawing.front - py) / drawing.scale;
  const at = (uu: number, vv: number, y: number): Vec => [place.x + width / 2 - uu, place.y + y, place.z + vv];

  /** A box from u0 to u1, v0 to v1 and height y0 to y1, all in mm. */
  const block = (material: MaterialName, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number) => {
    const a = at(u0, v0, y0);
    const b = at(u1, v1, y1);
    parts.box(material, flat(a[0], b[0], a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2])));
  };

  return {
    u,
    v,
    at,
    block,
    /** A box over the drawing's rectangle from (px0, py0) to (px1, py1), from height y0 to y1 mm. */
    rect: (material: MaterialName, px0: number, px1: number, py0: number, py1: number, y0: number, y1: number) =>
      block(material, u(px0), u(px1), v(py1), v(py0), y0, y1),
    /** An upright cylinder at the drawing's (px, py) with radius r in drawing pixels, from height y0 to y1 mm. */
    round: (material: MaterialName, px: number, py: number, r: number, y0: number, y1: number, sides = 20) =>
      parts.tube(material, at(u(px), v(py), y0), at(u(px), v(py), y1), r / drawing.scale, sides),
    /** A side profile, points [v, height] in mm, drawn out across the width from u0 to u1. */
    prism: (material: MaterialName, u0: number, u1: number, points: [number, number][]) => {
      const shape = new THREE.Shape(points.map(([vv, y]) => new THREE.Vector2(vv, y)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: u1 - u0, bevelEnabled: false });
      g.rotateY(-Math.PI / 2); // the shape's x becomes z, the extrusion runs towards -x
      g.translate(...at(u0, 0, 0));
      parts.add(material, g);
    },
  };
}
