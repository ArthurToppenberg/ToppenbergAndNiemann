// How each fixture looks in 3D, by its id.

import type { Model3D } from "@app/truss/3d";
import type { LightPart } from "./types";
import { stairville } from "./fixtures/stairville/3d";

export const LIGHT_MODELS: Record<string, Model3D<LightPart>> = { stairville };
