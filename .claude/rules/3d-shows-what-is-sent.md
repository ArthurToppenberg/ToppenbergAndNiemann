# The 3D view shows what the app sends as DMX, and only that

The light designer must be sure that what the 3D view shows is exactly what the app sends to the helper as
DMX. The view is a picture of a DMX output (`createDmx` in `apps/app/lib/dmx.ts`), never a second opinion.

- The lights in the 3D view are lit only from the levels an output sent (`getLevel`, `onLevels`, `useLevels`
  in `apps/app/lib/use-levels.ts`). With no helper connected the view still shows those levels, and that is correct.
- Nothing that drives output may also draw itself in the 3D view: not an effect from its own sim, not a
  parallel path, not an override or a "higher wins" mix of the view's levels. A source writes to an output, and
  the 3D view follows from that. A new source of output needs no code in the 3D view. The sim may move a
  volume (the plane) in the scene, never light a light.
- The 3D view never replaces, zeroes or leaves out the levels of lights an effect doesn't hit. A light shows
  what is sent on it, whoever sent it.

## The live output and previews

- There is one live output (`dmx`). It goes to the helper, and so to the real lights. Sliders and live effects write to it.
- A preview gets an output of its own (`createDmx()` with no helper), made fresh for that one run and let go of
  when the run ends. A preview runs through the same code as a live effect (`effect-runner.ts`) and only writes
  to that output. It never writes to the live one, and never touches the real lights or the live sliders.
- The 3D view shows the output of what is running: the preview's while a preview runs, else the live one. It
  never shows a mix of two outputs.
- If the 3D view and the output it is showing could disagree anywhere, that is a bug, not a detail. Fix it, or
  ask Arthur if the fix would remove something he asked for.

See also `dmx-writes-only-what-it-drives.md`.
