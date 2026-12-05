# Truss reference material

Manufacturer CAD and drawings behind the truss models. Where the tubes run is in
`packages/stage/src/truss.ts`; both renderers draw from it.

Everything in this folder except this file is git-ignored: it is large and under the vendors' terms.
It only exists on the machine it was downloaded to. Downloaded 2026-12-05 and 2026-12-06.

## What is here

| Folder | Source | Contents | Used for the models |
|---|---|---|---|
| `globaltruss-com-f34-drawings/` | Product pages, e.g. https://www.globaltruss.com/sq-4113 | Dimensioned PDF drawings, SQ-4109 to SQ-4115, with 4110-75 (75 cm) and 4110-875 | **Yes**: the straight sections |
| `globaltruss-de-f34/` | https://globaltruss.de/en/F34-250cm/F34250 (downloads) | F34 data sheet, static calculation, DWG archive (zipped) | Data sheet: tube sizes |
| `globaltruss-com-f34/` | https://www.globaltruss.com/downloads | F34 DWG files (zip and extracted) | No (DWG not read) |
| `eurotruss-2d/`, `eurotruss-3d/` | https://www.eurotruss.com/eurotruss-dwg/ | Eurotruss DWG library, 2D and 3D (a few STEP files) | No (DWG not read) |
| `globaltruss-de-vectorworks/` | https://globaltruss.de/en/Services/Downloads/ | Vectorworks library, 335 MB, zipped | **No, and must not be** |

- The Vectorworks library's licence (inside the zip) only allows use within Vectorworks, and forbids
  converting or extracting the files.
- https://www.xsftruss.com/dwg-truss-downloads/ was not downloaded: it sends each link to an email
  address you have to enter.
- No DWG or STEP file has been opened: there is no reader for them on the server.

The product renders used for the junctions are the main pictures on
https://globaltruss.de/en/F34-2-way-corner-C21-900/F34C21, `/F34-3-way-corner-T35/F34T35` and
`/F34-4-way-corner-C41/F34C41`, and for 60 and 80 cm `/F34-60cm/F34060` and `/F34-80cm/F34080`.
They are not saved here.

## Our pieces

| Ours | Closest reference | How its tubes were found |
|---|---|---|
| Straight 2.5 m | SQ-4113 / F34250 | Read from the drawing's vector lines |
| Straight 80 cm and 60 cm | F34080, F34060 | No drawing: two diagonals in a V (renders), placed from the 50 and 75 cm drawings; about ±40 mm |
| 2-way 90° corner | SQ-4121 / C21 | Camera fitted to the render; diagonals good to about ±25 mm |
| 3-way T | T35 | Built as C41 with one arm; compared with the render by eye |
| 4-way (NaxPro) | C41, a stand-in: none of these vendors makes NaxPro | Camera fitted to the render; end frames good to about ±20 mm, diagonals ±40 mm |

## Measurements

- Profile 290 × 290 mm, chords 240 mm apart, middle to middle. Chords 50 × 2 mm, braces 20 × 2 mm.
- Each chord ends in a 50 mm receiver for a conical coupler, within the piece's length.
- A square frame of braces crosses each end, its middle 80 mm from the end.
- Diagonals on all four faces, 20 mm clear of the end frame and of each other. From 1 m up, the end
  diagonals are at 39° and those between at 43.5°, advancing 250 mm each. At 50 cm there are two at 62°, at 75 cm two
  at 39°. (The 87.5 cm has three; we own none, and the model would draw it as a V.)
- Each face's zigzag starts on the chord where the previous face's turns, so opposite faces mirror
  each other. (The drawings' side views leave the far face out.)
- Corner C21: 500 × 500 × 290 mm. C41: 500 × 500 × 290 mm, 8.8 kg.
- T35: 290 × 500 × 500 mm. **Our model is 495 mm deep** (`TEE_STEM` in `model.ts`); not changed,
  since that would move connection points in saved designs.
