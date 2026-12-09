// What an emitter shows. Plain data in, no three.js.

import type { Emitter, LightProfile } from "./types";

/**
 * The colour an emitter glows, red, green and blue from 0 to 255, when the channels of its light are at `levels`
 * (one for each channel of the profile, in its order). A dimmer channel of the emitter scales it. Nothing is worked
 * out from the surroundings: the emitter just shows its own colour.
 */
export function emitterColor(profile: LightProfile, emitter: Emitter, levels: readonly number[]): [number, number, number] {
  const color: [number, number, number] = [0, 0, 0];
  let dimmer = 1;
  for (const number of emitter.channels) {
    const level = levels[number - 1] ?? 0;
    switch (profile.channels[number - 1]?.function) {
      case "red":
        color[0] = level;
        break;
      case "green":
        color[1] = level;
        break;
      case "blue":
        color[2] = level;
        break;
      case "dimmer":
        dimmer = level / 255;
        break;
    }
  }
  return [color[0] * dimmer, color[1] * dimmer, color[2] * dimmer];
}
