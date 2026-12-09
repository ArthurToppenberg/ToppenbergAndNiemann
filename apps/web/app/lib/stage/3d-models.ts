// Every part kind's 3D model. The looks live with the parts: truss, lights and gear each have a ./3d.

import { smokeMachine, speaker, subwoofer, table } from "@app/objects/3d";
import { LIGHT_MODELS } from "@app/fixtures/3d";
import { trussModel, type Model3D } from "@app/truss/3d";
import { ledPar, lightBar, movingHead } from "./lights-3d";
import type { PartKind, StagePart } from "./model";

export const models: Record<PartKind, Model3D<StagePart>> = {
  straight: trussModel,
  corner: trussModel,
  tee: trussModel,
  cross: trussModel,
  euro: lightBar,
  stairville: LIGHT_MODELS.stairville,
  moving: movingHead,
  par: ledPar,
  smoke: smokeMachine,
  speaker,
  subwoofer,
  table,
};
