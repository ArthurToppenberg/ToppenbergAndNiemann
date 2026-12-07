# @app/stage

Stage designs as JSON, drawn in 2D and 3D. It puts together the packages below it:

| Package | Holds | Entry points |
|---|---|---|
| `@app/render` | The part type, number format and the three.js setup, materials and mesh helpers. Knows nothing about truss or lights | `.`, `./2d`, `./3d` |
| `@app/truss` | Sizes, where the tubes run, the pieces and their ends, how many we own (`src/stock.ts`), looks | `.`, `./2d`, `./3d` |
| `@app/lights` | Fixtures and their looks | `.`, `./2d`, `./3d` |
| `@app/gear` | Speakers, subwoofer, smoke machine, DJ table, CDJ, mixer, person, and their looks | `.`, `./2d`, `./3d`, `./person` |
| `@app/stage` | The JSON format (`stage.schema.json`) and its loader (`loadStage`); `<StageDiagram>` (`./2d`), a front-view SVG rendered on the server; `<Stage3D>` (`./3d`), a model you can turn, with its light show (`./engine`) | `.`, `./2d`, `./3d`, `./engine` |
| `@app/editor` | The truss editor: `<StageEditor>` full-window on the website's `/editor`, and its parts (`<StageEditorProvider>`, `<StageToolbox>`, `<StageView>`) as panels in tn app (`apps/app`). Its text is in `./copy` | `.`, `./copy` |

Imports go one way: `render` → `truss` → `lights` and `gear` → `stage` → `editor` → apps. `lights` and
`gear` don't import each other. Only `./3d`, `./engine` and `./person` bring in three.js, and what the
browser needs of it is loaded lazily.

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
  "$schema": "../../../../../packages/stage/stage.schema.json",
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

1. `@app/lights`, `src/model.ts`, or `@app/gear`, `src/index.ts`: add the kind to `LightKind` or `GearKind` and a
   builder with its name and size. A light tn app can place also goes in `@app/lights`, `src/pieces.ts`. A truss
   piece goes in `@app/truss`, `src/model.ts`.
2. `src/load.ts` and `stage.schema.json` here: add its JSON type.
3. Add how it looks in the same package (`2d` and `3d`), and list it in `src/2d-models.ts` and
   `src/3d-models.ts` here. Truss is different: add its tubes in `@app/truss`, `src/truss.ts`, and both
   draw it from there.
