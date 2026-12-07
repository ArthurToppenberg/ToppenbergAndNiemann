// Pioneer DJ DJM-A9 mixer, laid out from the drawings in its operating instructions: controls from the
// top panel (p. 9), heights and sockets from the front and rear panels (p. 10). Its box is the
// published 407.4 × 458.3 × 107.9 mm (W × D × H), with the antenna folded back.

import { DJ_MIXER } from "../../index";
import type { MaterialName, Parts } from "@app/render/3d";
import { panel, type Place } from "./panel";

/** The top-panel drawing's calibration. */
const DRAWING = { left: 322, front: 958, scale: 1.335 };

const FOOT = 3;
const DECK = 87.5; // the top panel's surface
const CHASSIS_D = 425; // without the sockets and antenna behind it
const TOP = DJ_MIXER.h; // the tallest knobs

/** Middle of each of the four channel strips, in drawing pixels. */
const CHANNELS = [487, 544, 601, 658];

/** Turned knobs outside the channel strips: [px, py, radius (px), height of its top (mm)]. */
const KNOBS: [number, number, number, number][] = [
  // Mic section.
  [358, 488, 11, 104], [358, 520, 11, 104], [358, 557, 11, 104], [358, 590, 11, 104], [358, 749, 14, TOP], [358, 827, 14, TOP],
  // Sound Color FX and headphones A.
  [422, 749, 12, TOP], [422, 828, 12, TOP], [422, 866, 12, TOP],
  // Master, booth and headphones B.
  [722, 434, 12, 104], [722, 628, 9, 100], [722, 654, 9, 100], [722, 685, 13, 103.5], [722, 797, 10, 106], [722, 828, 10, 106],
  // Multi I/O and Beat FX.
  [770, 440, 10, 100], [770, 478, 11, 104], [806, 722, 12, 101], [806, 825, 11, 104], [806, 870, 13, TOP],
];

/** Flat buttons and switches: [px0, px1, py0, py1] in drawing pixels. */
const BUTTONS: [number, number, number, number][] = [
  // Mic FX and mic reverb.
  [348, 368, 651, 663], [348, 368, 677, 690], [348, 368, 705, 718], [348, 368, 788, 800],
  // Feedback reducer, Bluetooth, MIDI.
  [412, 432, 482, 494], [412, 432, 515, 528], [412, 432, 550, 563], [412, 432, 577, 590],
  // Sound Color FX.
  [399, 418, 651, 663], [427, 445, 651, 663], [399, 418, 678, 690], [427, 445, 678, 690], [399, 418, 705, 718], [427, 445, 705, 718],
  // Headphones A and B, and the cue buttons by the master.
  [399, 417, 788, 801], [427, 444, 788, 801], [700, 716, 761, 774], [729, 745, 761, 774], [700, 722, 713, 725], [729, 744, 713, 725],
  // Beat FX: beat, FX frequency, channels 1-4 and the channel select row.
  [771, 795, 626, 638], [817, 841, 626, 638], [770, 789, 683, 694], [797, 816, 683, 694], [823, 842, 683, 694], [823, 840, 665, 671],
  ...[767, 788, 809, 830].flatMap((x): [number, number, number, number][] => [[x, x + 14, 757, 767], [x, x + 14, 782, 791]]),
];

/** Slide switches (their middle block stands up): [px0, px1, py0, py1]. */
const SWITCHES: [number, number, number, number][] = [
  [412, 432, 625, 636], // Color FX centre lock
  [801, 811, 430, 448], // insert source
  [712, 733, 853, 866], // EQ / isolator
  [711, 733, 880, 893], // channel fader curve
  [711, 733, 907, 920], // crossfader curve
  ...CHANNELS.map((x): [number, number, number, number] => [x - 11, x + 11, 871, 885]), // crossfader assign
];

/** Sockets on the front and rear faces: [pixels across, pixels down, radius (px)] in the p. 10 drawings. */
const FRONT_SOCKETS: [number, number, number][] = [[894, 433, 13], [935, 433, 8]];
const REAR_SOCKETS: [number, number, number][] = [
  ...[438, 470, 528, 560, 620, 651, 710, 742].flatMap((x): [number, number, number][] => [[x, 930, 11], [x, 962, 11]]), // phono and line
  [260, 962, 19], [302, 962, 19], [260, 1037, 19], [302, 1037, 19], // return, send
  [351, 1005, 11], [351, 1037, 11], [384, 1005, 11], [384, 1037, 11], // rec out, master 2
  [443, 1023, 25], [505, 1023, 25], [563, 1037, 19], [607, 1037, 19], // master 1, booth
  [662, 1037, 12], [711, 1037, 12], [743, 1037, 12], [778, 1037, 12], [810, 1037, 12], // digital
  [875, 943, 25], [793, 962, 17], [393, 908, 13], [778, 908, 13], // mics, signal ground
];
/** Both face drawings: pixels per mm, the left edge's pixel and the pixel of the table under the unit. */
const FACE = { scale: 2.263, left: 100, front: 548, rear: 1078 };

export function mixer(parts: Parts, place: Place) {
  const p = panel(parts, place, DJ_MIXER.w, DRAWING);
  const { u, v, at, block, rect, round } = p;
  const w = DJ_MIXER.w;

  // Chassis on four feet, with the top panel on it.
  for (const u0 of [24, w - 43]) for (const v0 of [15, CHASSIS_D - 40]) block("cone", u0, u0 + 19, v0, v0 + 25, 0, FOOT);
  block("body", 0, w, 1, CHASSIS_D, FOOT, DECK - 1);
  block("grille", 0, w, 0, CHASSIS_D, DECK - 1, DECK);

  /** A knob: collar on the panel, grip, and a pointer on top turned to the back. */
  const knob = (px: number, py: number, r: number, top: number) => {
    round("cone", px, py, r, DECK, DECK + 1.5);
    round("knob", px, py, r * 0.74, DECK + 1.5, top - 1, 16);
    rect("steel", px - 0.8, px + 0.8, py - r * 0.72, py, top - 1, top);
  };
  const button = (px0: number, px1: number, py0: number, py1: number) => rect("knob", px0, px1, py0, py1, DECK, DECK + 2);
  /** A round button or socket: a metal ring round a dark middle. */
  const ring = (px: number, py: number, r: number) => {
    round("steel", px, py, r, DECK, DECK + 1.5);
    round("cone", px, py, r * 0.7, DECK + 1.5, DECK + 2.5);
  };
  /** A level meter: a column of segments, running back to front. */
  const meter = (px: number) => {
    rect("cone", px - 3, px + 3, 471, 604, DECK, DECK + 0.5);
    for (let i = 0; i < 15; i++) rect("signal", px - 2, px + 2, 473 + i * 8.7, 479 + i * 8.7, DECK, DECK + 1.5);
  };

  for (const x of CHANNELS) {
    knob(x, 444, 9, 101); // input select
    knob(x, 483, 10, 106); // trim
    for (const y of [524, 567, 611]) knob(x, y, 11, TOP); // EQ: high, mid, low
    // Sound Color FX: the big knob, wide up to a narrower dimpled cap.
    round("cone", x, 670, 16, DECK, DECK + 1.5);
    round("knob", x, 670, 14, DECK + 1.5, TOP - 3.4, 24);
    round("body", x, 670, 11, TOP - 3.4, TOP - 1);
    rect("steel", x - 0.8, x + 0.8, 660, 670, TOP - 1, TOP);
    meter(x + 31);
    button(x - 18, x + 1, 713, 725); // cue
    button(x + 7, x + 23, 713, 725);
    rect("cone", x - 14, x - 7, 737, 742, DECK, DECK + 1);
    // Channel fader: scale marks, slot, stem and cap.
    for (let y = 777; y <= 840; y += 7) rect("plate", x - 13, x - 6, y, y + 1.4, DECK, DECK + 0.5);
    rect("cone", x - 2, x + 2, 774, 843, DECK, DECK + 0.8);
    rect("steel", x - 1, x + 1, 806, 811, DECK, 96);
    rect("knob", x - 14, x + 14, 802, 815, 96, 102);
    rect("steel", x - 14, x + 14, 807.5, 809.5, 102, 103);
  }

  // Crossfader.
  rect("cone", 537, 610, 925, 929, DECK, DECK + 0.8);
  rect("steel", 570, 576, 926, 928, DECK, 97);
  rect("knob", 565, 581, 912, 943, 97, 103.3);
  rect("steel", 572, 574, 912, 943, 103.3, 104.3);

  for (const k of KNOBS) knob(...k);
  for (const b of BUTTONS) button(...b);
  for (const [px0, px1, py0, py1] of SWITCHES) {
    rect("cone", px0, px1, py0, py1, DECK, DECK + 1);
    const mx = (px0 + px1) / 2;
    const my = (py0 + py1) / 2;
    rect("steel", mx - 3, mx + 3, my - 4, my + 4, DECK + 1, DECK + 7);
  }
  ring(358, 625, 7); // talkover
  ring(358, 905, 9); // mic on
  ring(422, 907, 6); // headphones A, 3.5 mm
  ring(422, 931, 8); // and 6.35 mm
  ring(806, 478, 9); // insert
  ring(780, 658, 6); // auto / tap
  ring(831, 658, 5); // quantize
  ring(806, 655, 13); // tap
  ring(806, 917, 17); // Beat FX on / off

  // Clip lamp and the master meter, left and right.
  rect("cone", 714, 731, 455, 461, DECK, DECK + 1);
  meter(710);
  meter(736);

  // USB sockets: the two computers at the back left, and the one in Multi I/O.
  rect("cone", 335, 441, 412, 460, DECK, DECK + 1);
  rect("steel", 342, 355, 435, 448, DECK + 1, DECK + 2);
  rect("steel", 363, 375, 443, 449, DECK + 1, DECK + 2);
  rect("grille", 397, 438, 427, 455, DECK + 1, DECK + 2);
  rect("steel", 826, 849, 427, 455, DECK, DECK + 2);
  rect("cone", 829, 846, 431, 451, DECK + 2, DECK + 3);

  // Beat FX display and the X-pad under it.
  rect("cone", 763, 850, 509, 578, DECK, DECK + 1);
  rect("screen", 766, 846, 513, 573, DECK + 1, DECK + 2);
  rect("cone", 763, 850, 594, 612, DECK, DECK + 1);
  rect("knob", 766, 847, 600, 610, DECK + 1, DECK + 1.8);

  // Sockets on the front (headphones B) and on the back.
  const socket = (uu: number, y: number, r: number, v0: number, v1: number, material: MaterialName) =>
    parts.tube(material, at(uu, v0, y), at(uu, v1, y), r, 14);
  for (const [px, py, r] of FRONT_SOCKETS) {
    const uu = (px - FACE.left) / FACE.scale;
    const y = (FACE.front - py) / FACE.scale;
    socket(uu, y, r / FACE.scale, 0.2, 1.5, "steel");
    socket(uu, y, (r * 0.55) / FACE.scale, 0, 1, "cone");
  }
  for (const [px, py, r] of REAR_SOCKETS) {
    const uu = w - (px - FACE.left) / FACE.scale; // seen from behind, so mirrored
    const y = (FACE.rear - py) / FACE.scale;
    socket(uu, y, r / FACE.scale, CHASSIS_D - 1, CHASSIS_D + 2, "steel");
    socket(uu, y, (r * 0.6) / FACE.scale, CHASSIS_D - 1, CHASSIS_D + 2.8, "cone");
  }
  block("cone", w - 41, w - 20, CHASSIS_D - 1, CHASSIS_D + 3, 36, 57); // power switch
  block("cone", w - 41, w - 15, CHASSIS_D - 1, CHASSIS_D + 3, 8, 30); // mains inlet
  // Gain and level knobs sticking out at the back edge of the top panel.
  for (const [px0, px1] of [[394, 425], [458, 474], [640, 655], [685, 700], [826, 860]]) {
    block("body", u(px0), u(px1), CHASSIS_D - 1, v(383), DECK - 10, DECK);
  }

  // Bluetooth / Wi-Fi antenna, folded to point straight back.
  const antenna = u(356);
  socket(antenna, 60, 7, CHASSIS_D, CHASSIS_D + 7, "body");
  socket(antenna, 60, 5.5, CHASSIS_D + 5, DJ_MIXER.d, "body");
}
