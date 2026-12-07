# Plan: refactoring

Agreed with Arthur on 2026-12-07. One step at a time, in this order.

| Step | What | Status |
|---|---|---|
| 1 | Tests and CI checks | Done 2026-12-07. The CI job has not run yet |
| 2 | Split the packages by domain | Done 2026-12-07 |
| 3 | New saving system | Next |

## 1. Tests and CI checks

Tests for the saved truss format (with codes captured from the code as it was), the stage loader and the
tube geometry. Lint, type checks and tests run in CI and stop a deploy when they fail.

Run them with `pnpm lint`, `pnpm typecheck` and `pnpm test`.

## 2. Split the packages by domain

**No change in behaviour.** Start with step 1 reviewed and committed, so the move can be reviewed on its own.

`packages/stage`, `stage-2d` and `stage-3d` become:

| Package | Holds |
|---|---|
| `render` | three.js setup, materials, mesh helpers, the shared part type and number format. Knows nothing about truss or lights |
| `truss` | sizes, tubes, pieces and their ends, stock, 2D and 3D looks |
| `lights` | fixtures, 2D and 3D looks |
| `gear` | speakers, subwoofer, smoke machine, DJ table, CDJ, mixer, person |
| `stage` | puts them together: JSON loader and schema, diagram, 3D viewer, light show |
| `editor` | the truss editor and its text |

`db` and `ui` stay.

- Imports go one way: `render` → `truss` → `lights` and `gear` → `stage` → `editor` → apps. `lights` and
  `gear` don't import each other.
- 2D and 3D are separate entry points of a package (`@app/truss/2d`, `@app/truss/3d`).
- Saxen moves into `apps/web`.
- Split `editor-engine.ts` (saving, joining, dragging, drawing) while moving it.

Must hold:

- The tests move with their code and their fixtures stay unchanged. Today `stage-3d`'s tests import
  `../../stage/test/flatten`, and `stage`'s tests read the stage designs in `apps/web`.
- The order of `TRUSS_PIECES` does not change: saved universes store a piece as its index.
- three.js stays out of what the server renders and out of the toolbox, and is still loaded lazily.
- Update the `COPY packages/*/package.json` lines in the `Dockerfile`, the `@source` paths in both apps'
  `globals.css`, the lockfile, the package list in `CLAUDE.md`, and both READMEs.

Check: tests, type checks and lint pass. The 3D geometry and the 2D drawings are not covered by step 1, so
record them for the site's stages before moving anything and compare afterwards. Build in a copy of the
repo, never in this folder.

## 3. New saving system

One saving system for every part of a universe; each part keeps its own data.

```
UniversePart   (one row per universe and part)
  universeId
  part         "truss", later "lights", "programming"
  data         JSON, checked against that part's definition before it is saved
  updatedById, updatedAt
```

```jsonc
// truss: turn is one of the 24 quarter turns, position is in whole mm
{ "pieces":   [{ "id": "k3f9", "type": "straight-2500", "position": [0, 0, 0], "turn": 0 }] }
```

- Every placed thing has an id, made in the browser, that never changes.
- The database holds only what was placed. Sizes, looks and stock stay in code.
- Stock is counted by type id, not by the Danish name.
- One autosave and one endpoint handle any part. A save from a tab that has been open for a while must
  keep working across deploys, and requests sent with `keepalive` are limited to about 64 KB.

Moving the existing universes:

1. A migration adds `UniversePart`. `trusses` stays, so the running app keeps working.
2. A script reads each old code with the old decoder and writes the new data.
   It must stop and report any non-empty code that gives no pieces or doesn't encode back to itself: a
   damaged code decodes to nothing without an error, whatever the comment on `decodeDesign` says.
3. Deploy. Nobody should be editing from the script until the deploy is done, and every browser should
   show "Gemt" first: unsent changes are kept in the old format.
4. Later, a migration drops `trusses`, and the unused `designs` and `schema_steps`.

When two people edit the same part, the last save wins, as today. No revision numbers or conflict checks
for now.

## After the refactoring: lights

Not a step in this plan. Already agreed: lights become their own part, a light says which truss piece it
is on, and deleting that piece deletes the light.
