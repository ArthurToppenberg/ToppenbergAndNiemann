# DMX: write only what you drive, and nothing outranks anything else

All DMX output goes through the one singleton in `apps/app/lib/dmx.ts`. Whatever writes to it (an effect, a
slider, anything built later) follows these rules.

## Never write 0 to a channel you are not driving

- A source writes only the channels it is lighting right now. It never writes "everything else" to 0: not
  channels of other lights, not channels of its own lights that it isn't lighting, not channels of a light
  that has no emitter hit yet, and not channels it never sets (mode, strobe, macro).
- A source may write 0 only to give back a channel it was lighting, such as an emitter fading off, or the
  effect stopping. Then only those channels go to 0.
- Why: effects have to blend and run at the same time. A source that clears what it doesn't drive wipes what
  the others set, and that ruins them.
- This holds inside one effect too: an unlit emitter or light is left as it is, not set to 0.

## No source has priority over the output

- No part of the app outranks another: not the DMX editor over effects, not effects over the sliders, not a
  new feature over either. Don't add a layer, a mixer, a "higher wins" rule or a special case that makes one
  source win over another without Arthur saying so.
- The one exception is on purpose and already there: a channel whose slider is on has its slider position put
  back on every tick. The switch decides who drives that channel, and it is the slider's own channel while on.
- The on/off switch only turns the virtual slider on or off. It never mutes, blacks out or changes what a
  channel sends in its own right.

## When a change needs one of these broken

If a change seems to need a source to write 0 to channels it doesn't drive, or to outrank another source,
ask Arthur first. If two effects light the same channel, the rule for combining them is Arthur's to give.
