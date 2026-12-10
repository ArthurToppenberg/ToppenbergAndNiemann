// How the objects the editor places look in 3D, by their id. Its own entry point: the DJ booth holds the person.

import type { Model3D } from "@app/truss/3d";
import { DJ_BOOTH_ID } from "./dj-booth";
import { djBooth } from "./dj-booth/3d";
import { EUROPALLET_ID } from "./europallet";
import { europallet } from "./europallet/3d";

export const OBJECT_MODELS: Record<string, Model3D> = { [DJ_BOOTH_ID]: djBooth, [EUROPALLET_ID]: europallet };
