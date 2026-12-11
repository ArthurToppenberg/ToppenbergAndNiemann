# Code smells

## Files over 500 lines

Counted on 2026-12-11 from source files tracked by git (ts, tsx, js, sh, py, css, prisma, sql). Prisma migrations and `.claude/skills/security-audit/` are left out. Only line counts were checked; the files were not read.

| Lines | File | Note |
|---|---|---|
| 958 | `apps/app/app/Programming.tsx` | Biggest file. `CurveEditor.tsx` is beside it. |
| 770 | `apps/web/app/components/saxen/saxen-engine.ts` | |
| 568 | `packages/editor/src/show-engine.ts` | Just over the limit. Has uncommitted changes. |
| 557 | `packages/editor/src/editor-engine.ts` | Just over the limit. |

## Effects never drive the dimmer channel

Counted on 2026-12-11. An emitter's curve scales only the red, green and blue channels of a light (`packages/editor/src/effect-sim.ts`). A channel with the dimmer function is never written by an effect, so a light that has one must have it set another way. Some DMX lights are RGB only and some have a separate dimmer; how an emitter should treat the dimmer is still to be decided. No light profile in `packages/fixtures` has a dimmer channel today.
