// The placed lights of a universe as the configuration and the programming show them. Used by the browser.

import { LIGHT_PIECES, fixtureById, type Channel, type LightsData } from "@app/fixtures";
import type { PatchData } from "./patch.ts";

/** A placed light: its name (the piece's name and a count), the colour it has everywhere, and its channels. */
export type Light = { id: string; name: string; channels: number; channelList: Channel[]; color: string };

/** The lights that are placed, in the order they were placed. A light whose type is gone is left out. */
export function lightsOf(lights: LightsData): Light[] {
  const count: Record<string, number> = {};
  return lights.fixtures.flatMap((f, i) => {
    const piece = LIGHT_PIECES.find((p) => p.id === f.type);
    const channelList = fixtureById(f.type)?.profile.channels;
    if (!piece || !channelList?.length) return [];
    count[f.type] = (count[f.type] ?? 0) + 1;
    return [{ id: f.id, name: `${piece.name} ${count[f.type]}`, channels: channelList.length, channelList, color: `hsl(${(i * 67) % 360} 55% 42%)` }];
  });
}

/** Which light and which of its channels (from 0) is on each DMX address. */
export function channelOwners(lights: Light[], patch: PatchData | null): Map<number, { light: Light; index: number }> {
  const byId = new Map(lights.map((l) => [l.id, l]));
  const owners = new Map<number, { light: Light; index: number }>();
  for (const { id, address } of patch?.fixtures ?? []) {
    const light = byId.get(id);
    if (light) light.channelList.forEach((_, index) => owners.set(address + index, { light, index }));
  }
  return owners;
}

/** What each patched light's channels are sending, in the order of its profile, by the light's id. */
export function levelsOf(lights: Light[], patch: PatchData | null, sent: (channel: number) => number): Record<string, number[]> {
  const byId = new Map(lights.map((l) => [l.id, l]));
  const levels: Record<string, number[]> = {};
  for (const { id, address } of patch?.fixtures ?? []) {
    const light = byId.get(id);
    if (light) levels[id] = light.channelList.map((_, i) => sent(address + i));
  }
  return levels;
}
