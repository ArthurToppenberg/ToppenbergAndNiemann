// Every fixture, and what the rest of the package builds from them. A new light is a folder here and a line below.

import type { Fixture } from "../types";
import { stairville } from "./stairville";

export { STAIRVILLE } from "./stairville";

export const FIXTURES: Fixture[] = [stairville];

export const fixtureById = (id: string): Fixture | undefined => FIXTURES.find((f) => f.id === id);
