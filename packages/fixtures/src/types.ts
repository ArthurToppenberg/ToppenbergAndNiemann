// What a fixture is made of. Plain data, nothing in it is code: the editor for lights that is planned will
// make these and keep them in the database. No three.js here.

import type { Part } from "@app/render";

/** What a channel does to the light. */
export type ChannelFunction = "red" | "green" | "blue" | "dimmer" | "strobe";

export type Channel = { name: string; function: ChannelFunction };

/**
 * The smallest section of a light that DMX can light up on its own, not a single LED: the Stairville has 8,
 * one for each segment. `position` is the middle of it in mm in the light's own frame, the one its 3D model is
 * built in: the origin in the middle of the housing, x along the bar (the left end is negative), y up across
 * its face and z out of the face. `size` is how wide and high it is on the face, in mm, along x and y.
 * `channels` are the channels that light it, counted from 1 in the order of `LightProfile.channels`.
 */
export type Emitter = { position: [number, number, number]; size: [number, number]; channels: number[] };

/** The light in the mode it is run in. A channel's number is its place in `channels`, plus one. */
export type LightProfile = { channels: Channel[]; emitters: Emitter[] };

/** Everything we say about one kind of light. It lives in a folder of its own in `fixtures/`. */
export type Fixture = {
  /** Also the id of its piece in the toolbox, and what a placed light saves as its type. */
  id: string;
  name: string;
  detail: string;
  /** In mm, as it hangs lengthways in the front view. */
  width: number;
  height: number;
  /** How many of it we own. */
  stock: number;
  profile: LightProfile;
};

/** A light as the editor places it and the views draw it. */
export type LightPart<Kind extends string = string> = Part<Kind> & {
  /** Lights only: independently addressable segments. */
  segments?: number;
};
