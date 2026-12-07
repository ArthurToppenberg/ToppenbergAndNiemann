// Pioneer DJ CDJ-3000 player, from the drawings in its operating instructions: the top panel (p. 14)
// gives where everything sits, the rear panel (p. 17) the heights. The jog wheel and most controls
// stand behind the screen in that rear view, so their heights are estimates.

import { DJ_PLAYER } from "../../index";
import type { MaterialName, Parts } from "@app/render/3d";
import { panel, type Place } from "./panel";

const W = DJ_PLAYER.w;
const FOOT = 4;
/** The top of the deck, and the back of the chassis; the screen housing overhangs it. */
const DECK = 88;
const BACK = 424.6;

/** The screen housing leans up from its front edge, just above the deck, to the unit's highest point. */
const HOOD = { v0: 300, y0: 92, v1: DJ_PLAYER.d, y1: DJ_PLAYER.h, under: 77 };
const slope = (v: number) => HOOD.y0 + ((v - HOOD.v0) / (HOOD.v1 - HOOD.v0)) * (HOOD.y1 - HOOD.y0);

// The controls, in the top drawing's pixels.

/** Buttons and slots lying on the deck: [material, px0, px1, py0, py1, height above the deck]. */
const KEYS: [MaterialName, number, number, number, number, number][] = [
  // USB port and SD card slot, top left.
  ["grille", 324, 357, 458, 486, 2],
  ["cone", 330, 351, 466, 478, 2.4],
  ["grille", 323, 380, 514, 548, 1],
  ["cone", 330, 373, 528, 534, 1.4],
  // Slip and quantize.
  ["knob", 325, 348, 606, 619, 2],
  ["knob", 356, 379, 606, 619, 2],
  // Call/delete and hot cues A to H.
  ["knob", 325, 360, 660, 680, 2],
  ...[389, 434, 480, 525, 571, 617, 663, 708].map(
    (x): [MaterialName, number, number, number, number, number] => ["knob", x, x + 33, 660, 680, 2],
  ),
  // Beat jump.
  ["knob", 329, 352, 766, 785, 3],
  ["knob", 367, 390, 766, 785, 3],
  // Direction lever in its housing.
  ["grille", 326, 385, 810, 845, 1],
  ["knob", 331, 352, 813, 843, 13],
  // Cue/loop call.
  ["knob", 627, 648, 690, 708, 2],
  ["knob", 653, 673, 690, 708, 2],
  // Back, tag track, track filter and shortcut, around the selector.
  ["knob", 741, 764, 478, 500, 2],
  ["knob", 767, 790, 478, 500, 2],
  ["knob", 741, 764, 573, 595, 2],
  ["knob", 767, 790, 573, 595, 2],
  // Vinyl and jog mode, beat sync, master, key sync.
  ["knob", 749, 775, 691, 708, 2],
  ["knob", 777, 803, 691, 708, 2],
  ["knob", 750, 770, 736, 753, 2],
  ["knob", 780, 801, 736, 753, 2],
  ["knob", 761, 791, 762, 775, 2],
  // Tempo slider: plate, slot, cap and the cap's white line.
  ["grille", 757, 793, 874, 1070, 0.6],
  ["cone", 773, 777, 890, 1054, 1],
  ["knob", 761, 789, 957, 988, 11],
  ["steel", 761, 789, 971, 974, 11.4],
];

/** Round buttons and knobs on the deck: [material, px, py, radius, height above the deck]. */
const ROUND: [MaterialName, number, number, number, number][] = [
  ["knob", 371, 493, 10, 3], // USB stop
  ["knob", 352, 582, 7, 8], // time mode / auto cue
  ["knob", 340, 698, 13, 3], // loop in, out, reloop
  ["knob", 379, 698, 13, 3],
  ["knob", 426, 698, 12, 3],
  ["knob", 340, 739, 10, 3], // beat loop 4 and 8
  ["knob", 379, 739, 10, 3],
  ["knob", 340, 884, 13, 3], // track search
  ["knob", 371, 884, 13, 3],
  ["knob", 340, 925, 13, 3], // search
  ["knob", 371, 925, 13, 3],
  ["knob", 696, 698, 11, 3], // delete and memory
  ["knob", 724, 698, 7, 3],
  ["grille", 764, 536, 30, 4], // selector: base, knob and cap
  ["knob", 764, 536, 20, 21],
  ["steel", 764, 536, 13, 23],
  ["knob", 775, 661, 11, 13], // vinyl speed adjust
  ["knob", 704, 744, 10, 12], // jog adjust
  ["knob", 775, 819, 7, 3], // tempo range, master tempo, tempo reset
  ["knob", 775, 855, 7, 3],
  ["knob", 728, 972, 10, 3],
  ["plate", 355, 983, 27, 2], // cue, ringed
  ["knob", 355, 983, 23, 5],
  ["green", 355, 1054, 27, 2], // play/pause, ringed green
  ["knob", 355, 1054, 23, 5],
];

const JOG = { px: 565, py: 877, r: 173, grips: 24 };

/** The sockets on the back, in the rear drawing's pixels: [material, px0, px1, py0, py1]. */
const SOCKETS: [MaterialName, number, number, number, number][] = [
  ["knob", 353, 382, 358, 383], // power
  ["grille", 413, 470, 344, 391], // audio out
  ["grille", 473, 508, 344, 391], // digital out
  ["cone", 462, 508, 402, 437], // AC in
  ["grille", 562, 599, 345, 391], // LINK
  ["cone", 579, 684, 395, 429], // vent
  ["grille", 685, 706, 345, 391], // USB
];
/** The rear drawing: the pixels of its left edge and the table surface, and pixels per mm. */
const REAR = { left: 317, bottom: 450, scale: 1.62 };

export function player(parts: Parts, place: Place) {
  const { u, v, block, rect, round, prism } = panel(parts, place, W, { left: 314.5, front: 1096.5, scale: 1.527 });

  // Chassis on four feet.
  for (const u0 of [6, W - 66]) {
    for (const v0 of [8, BACK - 48]) block("cone", u0, u0 + 60, v0, v0 + 40, 0, FOOT);
  }
  block("body", 0, W, 0, BACK, FOOT, DECK);

  // Screen housing, with the 9" screen and the row of source buttons on its slope.
  prism("body", u(389), u(741), [
    [HOOD.v0, DECK],
    [HOOD.v0, HOOD.y0],
    [HOOD.v1, HOOD.y1],
    [HOOD.v1, HOOD.under],
    [BACK, HOOD.under],
    [BACK, DECK],
  ]);
  const onSlope = (material: MaterialName, px0: number, px1: number, py0: number, py1: number, t: number) => {
    const [v0, v1] = [v(py1), v(py0)];
    prism(material, u(px0), u(px1), [
      [v0, slope(v0)],
      [v1, slope(v1)],
      [v1, slope(v1) + t],
      [v0, slope(v0) + t],
    ]);
  };
  onSlope("screen", 407, 721, 455, 627, 0.8);
  for (const x of [406, 460, 515, 570, 625, 680]) onSlope("knob", x, x + 45, 431, 443, 1.5);

  for (const [material, px0, px1, py0, py1, h] of KEYS) rect(material, px0, px1, py0, py1, DECK, DECK + h);
  for (const [material, px, py, r, h] of ROUND) round(material, px, py, r, DECK, DECK + h);

  // Jog wheel: the grip ring with its dimples, a trimmed top plate and the display in the middle.
  const { px, py, r, grips } = JOG;
  round("grille", px, py, r + 3, DECK, DECK + 3, 64);
  round("platter", px, py, r, DECK, DECK + 11, 64);
  for (let i = 0; i < grips; i++) {
    const a = ((i + 0.5) / grips) * Math.PI * 2;
    round("grille", px + Math.cos(a) * 153, py + Math.sin(a) * 153, 11, DECK + 11, DECK + 11.6, 12);
  }
  round("steel", px, py, 134, DECK + 11, DECK + 13, 64);
  round("platter", px, py, 131, DECK + 11, DECK + 14, 64);
  round("steel", px, py, 73, DECK + 14, DECK + 15, 48);
  round("cone", px, py, 70, DECK + 14, DECK + 16, 48);
  round("screen", px, py, 50, DECK + 16, DECK + 16.5, 40);

  // The back panel, under the overhang. Seen from behind, u runs the other way.
  for (const [material, px0, px1, py0, py1] of SOCKETS) {
    const [u0, u1] = [px1, px0].map((x) => W - (x - REAR.left) / REAR.scale);
    const [y0, y1] = [py1, py0].map((y) => (REAR.bottom - y) / REAR.scale);
    block(material, u0, u1, BACK, BACK + 0.8, y0, y1);
  }
}
