// The truss pieces the editor can build with: the inventory's six, each with its connecting ends
// ("ports"). No three.js here, so the toolbox can list them without downloading it.

import {
  CORNER_LEG,
  CROSS_SIZE,
  PROFILE,
  TEE_LENGTH,
  TEE_STEM,
  corner,
  cross,
  straight,
  tee,
  type TrussKind,
  type TrussPart,
} from "./model";
import type { Vec } from "@app/render/3d";

/** A connecting end: the middle of its face (mm, in the piece's own frame) and the way it points. */
export type Port = { at: Vec; dir: Vec };

export type TrussPiece = {
  id: string;
  name: string;
  /** The part the 3D model is built from, placed so the piece's ends meet in the origin. */
  part: TrussPart<TrussKind>;
  ports: Port[];
  /**
   * Axes (in the piece's own frame) a quarter turn around leaves the piece looking the same, like
   * the long axis of a straight section. The editor hides the turns around them.
   */
  alike?: Vec[];
};

const H = PROFILE / 2;
/** From a corner's origin, where the middle lines of its legs meet, to the end of a leg. */
const LEG = CORNER_LEG - H;

const section = (length: number): TrussPiece => {
  const part = straight(`straight-${length}`, -length / 2, -H, length, "horizontal");
  return {
    id: part.id,
    name: part.name,
    part,
    ports: [
      { at: [-length / 2, 0, 0], dir: [-1, 0, 0] },
      { at: [length / 2, 0, 0], dir: [1, 0, 0] },
    ],
    alike: [[1, 0, 0]],
  };
};

const piece = (part: TrussPart<TrussKind>, ports: Port[], alike?: Vec[]): TrussPiece => ({ id: part.id, name: part.name, part, ports, alike });

export const TRUSS_PIECES: TrussPiece[] = [
  section(2500),
  section(800),
  section(600),
  piece(corner("corner", -H, -H), [
    { at: [LEG, 0, 0], dir: [1, 0, 0] },
    { at: [0, LEG, 0], dir: [0, 1, 0] },
  ]),
  piece(tee("tee", -TEE_LENGTH / 2, -H), [
    { at: [-TEE_LENGTH / 2, 0, 0], dir: [-1, 0, 0] },
    { at: [TEE_LENGTH / 2, 0, 0], dir: [1, 0, 0] },
    { at: [0, 0, -H - TEE_STEM], dir: [0, 0, -1] },
  ]),
  piece(cross("cross", -CROSS_SIZE / 2, -CROSS_SIZE / 2), [
    { at: [-CROSS_SIZE / 2, 0, 0], dir: [-1, 0, 0] },
    { at: [CROSS_SIZE / 2, 0, 0], dir: [1, 0, 0] },
    { at: [0, -CROSS_SIZE / 2, 0], dir: [0, -1, 0] },
    { at: [0, CROSS_SIZE / 2, 0], dir: [0, 1, 0] },
  ], [[0, 0, 1]]),
];
