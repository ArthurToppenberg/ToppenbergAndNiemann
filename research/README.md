# Reference material

Manufacturer CAD and drawings behind the truss and DJ gear models. Where the truss tubes run is in
`packages/truss/src/truss.ts`; the 2D and 3D looks both draw from it. The DJ gear is last.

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
- T35: 290 × 500 × 500 mm. **Our model is 495 mm deep** (`TEE_STEM` in `packages/truss/src/model.ts`); not changed,
  since that would move connection points in saved designs.

## DJ gear

Pioneer DJ / AlphaTheta publish no CAD for either unit, so the models are built from the operating
instructions. Downloaded 2026-12-06.

| Folder | Source | Contents | Used for the models |
|---|---|---|---|
| `pioneerdj-cdj-3000/` | https://cdn01.4wall.com/cms/rentals/files/f6835e4eabc543.pdf (a rental firm's copy of the manual) | Operating instructions | **Yes**: top panel (p. 14), rear panel (p. 17), dimensions (p. 83) |
| `pioneerdj-cdj-3000/` | https://www.pioneerdj.com/en/product/dj-players-turntables/cdj-3000/ | The official product page, saved | Dimensions, same as the manual |
| `pioneerdj-djm-a9/` | https://cdn01.4wall.com/cms/rentals/files/f6835eb526b3d2.pdf (the same) | Operating instructions | **Yes**: top panel (p. 9), front and rear panel (p. 10), dimensions (p. 89) |
| `pioneerdj-djm-a9/` | https://www.pioneerdj.com/en/product/dj-mixers/djm-a9/ | The official product page, saved | Dimensions, same as the manual |

| Unit | Width × depth × height, mm | Notes |
|---|---|---|
| CDJ-3000 | 329 × 453 × 118 | Weight 5.5 kg |
| DJM-A9 | 407.4 × 458.3 × 107.9 | Weight 10.2 kg. 140.7 high with the antenna upright; modelled pointing back |

The panel drawings are to scale on both axes, so controls are placed straight from their pixels in the
pages rendered at 2.2× (`packages/objects/src/dj-table/panel.ts`). Heights not shown in a front or rear
view are estimates.

The table (1.5 × 0.7 m, 1 m high) and how the gear is spaced on it are assumed, not measured.

## The person in the booth

| Folder | Source | Contents | Used for the models |
|---|---|---|---|
| `microsoft-rocketbox/` | https://github.com/microsoft/Microsoft-Rocketbox, `Assets/Avatars/Adults/Male_Adult_08/Export/` | The avatar (FBX), its MIT licence, and the scripts that bake it | **Yes**: `packages/objects/src/person/mesh.ts` |

`node bake.mjs Male_Adult_08.fbx person.json 01` lowers the arms 37°, scales the figure to 1800 mm
and drops material 2, the hair cards, which need textures we don't ship. `mesh.ts` holds
the result as base64 (16-bit positions and triangle numbers) under the licence text. `load.mjs`
points at the three.js in this repository. `emit.py` writes the file from `person.json`.

## Lighting

| Folder | Source | Contents | Used for the models |
|---|---|---|---|
| `packages/fixtures/src/stairville/` | https://images.static-thomann.de/pics/atg/atgdata/document/manual/c_294835_512674_v7_en_online.pdf (Thomann, V7, 30.01.2023) | `manual-en.pdf`, the user manual for the Stairville LED Bar 240/8 RGB DMX 30° (it lives in the fixture's folder, not here) | **Yes**: size (p. 41), the connectors and display, and the brackets (p. 21) |
| `stairville-led-bar-240-8-rgb/` | https://www.thomann.co.uk/stairville_led_bar_2408_rgb_dmx_30.htm (item 294835) | `photos/`, the product photos | **Yes**: the LED grid, bracket shape, which end is which |

Downloaded 2026-12-07 (the photos).

The manual doesn't draw the face with the LEDs. From the photos: 3 rows of 80, so 10 columns per segment, which
gives its 96 red, 72 green and 72 blue. DMX modes (2, 3, 5 and 24 channels) are on pp. 35 to 39.

The manual's size is 1064 × 65 × 88 mm, without saying what each number spans (Thomann's product text calls it
the housing). Scaled by the XLR and IEC connectors in the drawing on p. 21, 1064 is knob to knob: the housing is
about 1000 mm long and 60 mm deep, and 88 mm is taken to be the brackets' feet. Those, the LED spacing and the
brackets' reach (130 mm) are measured off the drawing and photos, so about ±15 mm.
