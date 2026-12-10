// The DJ booth in 3D: the DJ table with its gear, and the person standing behind it facing the crowd.

import type { Model3D } from "@app/truss/3d";
import { person } from "../person/3d";
import { tableAt } from "../dj-table/3d";
import { BOOTH_PERSON } from ".";

const BOOTH_TABLE = tableAt(0);

export const djBooth: Model3D = (parts, p, ctx) => {
  BOOTH_TABLE(parts, p, ctx);
  person(parts, [p.x + p.w / 2, 0, -BOOTH_PERSON]);
};
