// The premade volumes: shapes in the scene that an effect can work within. Used by server and browser.
import type { VolumeKind } from "@app/editor/show";

/** A plane that goes on for ever in two axes (the floor's, X and Z). */
export const VOLUMES = ["plane"] as const satisfies readonly VolumeKind[];

export type VolumeId = (typeof VOLUMES)[number];

export const isVolume = (value: unknown): value is VolumeId => typeof value === "string" && (VOLUMES as readonly string[]).includes(value);
