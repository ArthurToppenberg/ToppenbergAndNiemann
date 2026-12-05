# @app/stage

Stage designs as JSON, and the model both renderers draw from.

| Package | What it does |
|---|---|
| `@app/stage` | The JSON format (`stage.schema.json`), its loader (`loadStage`), the part model and where each truss piece's tubes run (`src/truss.ts`) |
| `@app/stage-2d` | `<StageDiagram>`: a flat front-view SVG, rendered on the server. Looks: `src/models.tsx` |
| `@app/stage-3d` | `<Stage3D>`: a three.js model you can turn, loaded lazily. Looks: `src/models.ts`. The truss editor (`./editor`): `<StageEditor>` full-window on the website's `/editor`, and its parts (`<StageEditorProvider>`, `<StageToolbox>`, `<StageView>`) as panels in tn app (`apps/app`); its pieces are in `src/pieces.ts`, and how many we own in `@app/stage` (`src/stock.ts`). `<SaxenViewer>` (`./saxen`): the venue model on `/venue/saxen` |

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

1. `src/model.ts`: add the kind to `PartKind` and a builder with its name and size.
2. `src/load.ts` and `stage.schema.json`: add its JSON type.
3. `packages/stage-2d/src/models.tsx` and `packages/stage-3d/src/models.ts`: add how it looks. Truss is
   different: add its tubes in `src/truss.ts`, and both draw it from there.
