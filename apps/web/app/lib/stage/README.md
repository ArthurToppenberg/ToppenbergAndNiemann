# Stage designs (the website)

Stage designs as JSON, drawn in 2D and 3D, for the website only. tn app doesn't use any of this: it has the
packages below, and the editor draws its own 3D.

| Package | Holds | Entry points |
|---|---|---|
| `@app/render` | The part type, number format and the three.js setup, materials and mesh helpers. Knows nothing about truss or lights | `.`, `./3d` |
| `@app/truss` | Sizes, where the tubes run, the pieces and their ends, how many we own (`src/stock.ts`), looks, `buildRig` | `.`, `./3d` |
| `@app/fixtures` | Everything with DMX, one folder each in `src/` (e.g. `src/stairville/`, listed in `src/list.ts`): channels, emitters, sizes, stock and 3D look | `.`, `./3d` |
| `@app/objects` | What is neither truss nor a fixture: speakers, subwoofer, smoke machine, DJ table, CDJ, mixer, person, and their 3D looks | `.`, `./3d`, `./person` |
| `@app/editor` | The truss editor: `<StageEditor>` full-window on the website's `/editor`, and its parts (`<StageEditorProvider>`, `<StageToolbox>`, `<StageView>`) as panels in tn app (`apps/app`). Its text is in `./copy` | `.`, `./copy` |

Imports go one way: `render` → `truss` → `fixtures` and `objects` → `editor` → apps. `fixtures` and `objects` don't
import each other. Only `./3d` and `./person` bring in three.js, and what the browser needs of it is loaded lazily.

What is in this folder:

| File | Holds |
|---|---|
| `stage.schema.json`, `load.ts` | The JSON format and its loader (`loadStage`) |
| `model.ts` | `PartKind`, `StagePart`, `StageModel` |
| `lights.ts`, `lights-3d.ts`, `drawing/lights.tsx` | The euro lights, moving head and flat par, and the Stairville as a part of a design |
| `2d.tsx`, `2d-models.ts`, `drawing/` | `<StageDiagram>`, a front-view SVG rendered on the server, and every part's 2D drawing |
| `3d.tsx`, `3d-models.ts`, `engine.ts` | `<Stage3D>`, a model you can turn, its light show, and every part's 3D look |

## Designing a stage

A design is a front view: **x** to the right, **y** up from the floor, everything in **mm**. Each part is
placed by its bottom-left corner. The 3D view adds depth by itself: truss is centred, lights that sit on
truss go on its front face, and the DJ table stands behind the rig, with two CDJ-3000 players and a DJM-A9 mixer on it.

Truss can also go backwards: `z` (on `straight` and `corner`) is how far behind the rig's front face the
part's front face sits, in mm. A `straight` with `"direction": "depth"` runs back from there, and a
corner with `"depthwise": true` turns such a run (its horizontal leg runs front to back; `mirror` puts
the outer corner at the back). A run off a T's stem starts at `z` = 290 + `TEE_STEM` (495). The front
view draws parts with a `z` behind the rest, dimmed.

```json
{
  "$schema": "../stage/stage.schema.json",
  "id": "u-stage",
  "name": "U-formet scene",
  "parts": [
    {"type": "corner", "id": "corner-left", "x": 0, "y": 0},
    {"type": "straight", "id": "base", "x": 500, "y": 0, "length": 2500, "direction": "horizontal"},
    {"type": "euro-long", "id": "euro-0", "x": 735, "y": 110, "note": "monteret på bundtrussen"}
  ]
}
```

Part types: `straight` (with `length`, `direction`, `z`), `corner` (`mirror`, `flip`, `z`, `depthwise`), `tee`, `cross`,
`euro-long` (`direction`), `euro-short`, `stairville` (`direction`), `moving-head`, `led-par`,
`smoke-machine`, `speaker` (`model`: `EON710` or `EON712`), `subwoofer`, `dj-table` (only `x`).
Every part needs a unique `id`; `note` is optional. With the `$schema` line, VS Code completes and
checks the fields as you type.

The site's designs live in `apps/web/app/lib/stages/` and are loaded in `apps/web/app/lib/stages.ts`.
`loadStage` checks each file and fails the build on a typo, an unknown field or a repeated id, and
`gear.ts` fails it if a stage uses more of a piece than the inventory lists.

## Adding a new kind of part

1. `lights.ts` here (and `LightKind`), or `@app/objects`, `src/index.ts` (and `GearKind`): a builder with its name and
   size. A truss piece goes in `@app/truss`, `src/model.ts`. A light tn app can place is a fixture: a folder in
   `@app/fixtures`, `src/`, listed in `src/list.ts`.
2. `load.ts` and `stage.schema.json` here: add its JSON type.
3. Add how it looks: in 3D with its package (`./3d`), listed in `3d-models.ts` here; in 2D in `drawing/`, listed in
   `2d-models.ts`. Truss is different: add its tubes in `@app/truss`, `src/truss.ts`, and both draw it from there.
