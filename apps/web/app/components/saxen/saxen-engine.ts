// 3D model of Saxen, the bar in the basement of block 01 at Kampsax Kollegiet: the room, its furniture
// and a party light mode, seen by orbiting around it or by walking through it.
//
// Every coordinate is in cm, measured on the building drawing of 16/9 1977: x runs along the long side,
// z across, y up from the floor. The scene itself is in metres.
//
// Loaded on demand by <SaxenViewer> (saxen.tsx).

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { createRenderer, disposeMeshes } from "@app/render/3d";

/** The names written on things inside the model. */
export type SaxenSceneLabels = {
  danceFloor: string;
  bar: string;
  dj: string;
  pool: string;
  lounge: string;
  entrance: string;
  corridorDoor: string;
  stairDoor: string;
};

/** Which drawing lies under the model: the building drawing, the one with our markings, or none. */
export type SaxenPlan = "original" | "annotated" | "none";

export type SaxenOptions = {
  party: boolean;
  lowWalls: boolean;
  labels: boolean;
  cueSpace: boolean;
  plan: SaxenPlan;
  xray: boolean;
};

/** The fixed camera positions, plus walking around. */
export type SaxenView = "overview" | "top" | "dj" | "bar" | "pool" | "walk";

export type SaxenStats = { totalArea: number; danceArea: number; seats: number };

export type MountedSaxen = {
  stats: SaxenStats;
  apply: (options: SaxenOptions) => void;
  /** Flies to a camera position; "walk" starts walking, or stops if already walking. */
  show: (view: SaxenView) => void;
  /** Holds or releases one of the walking keys (a `KeyboardEvent.code`), for on-screen arrows. */
  move: (code: string, held: boolean) => void;
  dispose: () => void;
};

type Rect = { x0: number; x1: number; z0: number; z1: number };
/** A hole in a wall from `a` to `b` along it, between the heights `y0` and `y1`; a window gets glass. */
type Opening = { a: number; b: number; y0: number; y1: number; window?: boolean };
type Wall = Rect & { open?: Opening[]; column?: boolean };
/** The side of a sofa its back is on. */
type Side = "N" | "S" | "W" | "E";

const m = (cm: number) => cm / 100;

const WALL_HEIGHT = 250;
const LOW_WALL_HEIGHT = 105;

const WINDOW = { y0: 155, y1: 228, window: true };
const DOOR = { y0: 0, y1: 205 };

const WALLS: Wall[] = [
  { x0: -25, x1: 1333, z0: -22, z1: 0, open: [{ a: 160, b: 280, ...WINDOW }, { a: 600, b: 720, ...WINDOW }, { a: 1040, b: 1160, ...WINDOW }] },
  { x0: 1333, x1: 2335, z0: -29, z1: 0 },
  { x0: 2305, x1: 2335, z0: 0, z1: 498 },
  { x0: 1356, x1: 2305, z0: 483, z1: 498, open: [{ a: 1362, b: 1452, ...DOOR }] },
  { x0: 1333, x1: 1356, z0: 483, z1: 962 },
  { x0: -25, x1: 1333, z0: 951, z1: 962, open: [{ a: 180, b: 270, ...DOOR }, { a: 1060, b: 1150, ...DOOR }] },
  { x0: -25, x1: 0, z0: 0, z1: 951, open: [{ a: 365, b: 455, ...DOOR }] },
  { x0: 425, x1: 455, z0: 461, z1: 491, column: true },
  { x0: 865, x1: 895, z0: 461, z1: 491, column: true },
];

const DANCE_FLOOR: Rect = { x0: 1225, x1: 2025, z0: 8, z1: 475 };
const POOL: Rect = { x0: 958, x1: 1202, z0: 714, z1: 839 };
const DJ_DESK: Rect = { x0: 2033, x1: 2131, z0: 135, z1: 425 };
/** Floor space a cue needs around the pool table. */
const CUE_SPACE = 150;
/** Sofa length counted as one seat. */
const SEAT = 60;
const TOTAL_AREA = (1333 * 470.3 * 2 + 949 * 483) / 1e4;

const SOFAS: [x0: number, x1: number, z0: number, z1: number, back: Side][] = [
  [5, 330, 5, 90, "N"],
  [5, 90, 90, 280, "W"],
  [459, 577, 5, 190, "W"],
  [694, 821, 5, 190, "E"],
  [850, 977, 5, 190, "W"],
  [1104, 1221, 5, 190, "E"],
  [458, 540, 347, 550, "W"],
  [690, 775, 347, 550, "E"],
  [469, 850, 579, 650, "N"],
  [469, 545, 650, 930, "W"],
  [545, 880, 868, 946, "S"],
  [1245, 1329, 485, 690, "E"],
];

const TABLES: [x0: number, x1: number, z0: number, z1: number, height?: number][] = [
  [606, 684, 22, 178],
  [1012, 1094, 22, 178],
  [557, 665, 360, 538],
  [655, 831, 685, 775, 45],
];

const SPOTS: { at: [number, number, number]; area: "floor" | "lounge" | "bar" }[] = [
  { at: [1460, 238, 30], area: "floor" },
  { at: [1460, 238, 450], area: "floor" },
  { at: [1990, 238, 30], area: "floor" },
  { at: [1990, 238, 450], area: "floor" },
  { at: [1240, 238, 470], area: "lounge" },
  { at: [440, 238, 300], area: "bar" },
];

const VIEWS: Record<Exclude<SaxenView, "walk">, { position: [number, number, number]; target: [number, number, number] }> = {
  overview: { position: [3.5, 13.5, 19], target: [11.5, 0, 4.4] },
  top: { position: [11.5, 27, 4.76], target: [11.5, 0, 4.75] },
  dj: { position: [22.75, 1.9, 2.8], target: [14, 0.7, 2.6] },
  bar: { position: [1, 1.65, 7.4], target: [12, 0.9, 2.2] },
  pool: { position: [12.95, 3, 9.3], target: [8.4, 0.4, 5.6] },
};

const FLIGHT_MS = 1100;
/** Metres per second when walking. */
const WALK_SPEED = 2.2;
const DAY = new THREE.Color(15131353);
const NIGHT = new THREE.Color(328968);

const LABEL = "pointer-events-none whitespace-nowrap px-2 py-0.5 text-center font-display shadow";
const LABEL_STYLES = {
  plain: "bg-bone/90 text-xs font-bold text-ink",
  spot: "bg-signal text-xs font-bold text-ink",
  area: "bg-signal px-3 py-1 text-sm font-bold uppercase tracking-wide text-ink",
  door: "bg-ink/80 text-[11px] font-medium text-bone",
};

const standard = (color: number, roughness: number, more?: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...more });

/** A box between two corners, with rounded edges if `round` is given and fits. */
function box(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  material: THREE.Material,
  { round, cast = true }: { round?: number; cast?: boolean } = {},
) {
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0];
  const geometry =
    round && round * 2 < Math.min(w, h, d)
      ? new RoundedBoxGeometry(m(w), m(h), m(d), 3, m(round))
      : new THREE.BoxGeometry(m(w), m(h), m(d));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(m((x0 + x1) / 2), m((y0 + y1) / 2), m((z0 + z1) / 2));
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

/** A mesh at a point given in cm. */
function at(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(m(x), m(y), m(z));
  return mesh;
}

/**
 * Draws Saxen into `host`. `plans` are the addresses of the two floor drawings. `onView` is told which
 * view button is the current one (none after walking has been stopped).
 */
export function mountSaxen(
  host: HTMLElement,
  {
    plans,
    labels,
    onView,
  }: {
    plans: Record<Exclude<SaxenPlan, "none">, string>;
    labels: SaxenSceneLabels;
    onView: (view: SaxenView | null) => void;
  },
): MountedSaxen {
  // Throws without WebGL, before anything else has been set up.
  const renderer = createRenderer();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  // The name tags are HTML laid over the canvas; it is also what the pointer drags.
  const overlay = new CSS2DRenderer();
  const surface = overlay.domElement;
  surface.style.position = "absolute";
  surface.style.inset = "0";
  surface.style.touchAction = "none";
  host.appendChild(surface);

  const scene = new THREE.Scene();
  scene.background = DAY.clone();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 400);
  camera.position.set(...VIEWS.overview.position);
  const controls = new OrbitControls(camera, surface);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 1.5;
  controls.maxDistance = 60;
  controls.target.set(...VIEWS.overview.target);

  const materials = {
    floor: standard(9341571, 0.9),
    dance: standard(2763315, 0.3, { metalness: 0.15, emissive: 0 }),
    wall: standard(15986921, 0.95),
    column: standard(13881028, 0.9),
    glass: standard(10274012, 0.05, { transparent: true, opacity: 0.4 }),
    fabric: standard(4160853, 0.95),
    fabricDark: standard(3105603, 0.95),
    wood: standard(13608800, 0.5),
    woodDark: standard(5978917, 0.6),
    black: standard(1513242, 0.55),
    gear: standard(2368811, 0.35, { metalness: 0.4 }),
    felt: standard(1866320, 1),
    metal: standard(10132122, 0.3, { metalness: 0.9 }),
    led: new THREE.MeshBasicMaterial({ color: 16723317, toneMapped: false }),
    edge: new THREE.LineBasicMaterial({ color: 6183506, transparent: true, opacity: 0.45 }),
  };

  // ── Floor drawing ──
  const loader = new THREE.TextureLoader();
  const drawing = (url: string) => {
    const texture = loader.load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  const drawings = { original: drawing(plans.original), annotated: drawing(plans.annotated) };
  const planMaterial = new THREE.MeshBasicMaterial({ map: drawings.original, toneMapped: false, transparent: true, opacity: 0.95 });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(m(2048 * 1.955), m(1480 * 1.93)), planMaterial);
  plan.rotation.x = -Math.PI / 2;
  plan.position.set(m(284 * 1.955), -0.03, m(500 * 1.93));
  scene.add(plan);

  // ── Floor and walls ──
  scene.add(
    box(-25, 2335, -3, 0, -29, 498, materials.floor, { cast: false }),
    box(-25, 1356, -3, 0, 498, 962, materials.floor, { cast: false }),
    box(DANCE_FLOOR.x0, DANCE_FLOOR.x1, 0, 0.6, DANCE_FLOOR.z0, DANCE_FLOOR.z1, materials.dance, { cast: false }),
  );

  const walls = new THREE.Group();
  scene.add(walls);
  let lowWalls = false;

  const disposeLinesAndMeshes = (root: THREE.Object3D) =>
    root.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
    });

  const buildWalls = () => {
    disposeLinesAndMeshes(walls);
    walls.clear();
    const height = lowWalls ? LOW_WALL_HEIGHT : WALL_HEIGHT;
    for (const wall of WALLS) {
      const alongX = wall.x1 - wall.x0 >= wall.z1 - wall.z0;
      const start = alongX ? wall.x0 : wall.z0;
      const end = alongX ? wall.x1 : wall.z1;
      const solid = wall.column ? materials.column : materials.wall;
      const segment = (from: number, to: number, y0: number, y1: number, glass = false) => {
        if (y1 <= y0 || to <= from) return;
        let near = alongX ? wall.z0 : wall.x0;
        let far = alongX ? wall.z1 : wall.x1;
        if (glass) {
          // A thin pane in the middle of the wall.
          const middle = (near + far) / 2;
          near = middle - 1;
          far = middle + 1;
        }
        const material = glass ? materials.glass : solid;
        const mesh = alongX ? box(from, to, y0, y1, near, far, material) : box(near, far, y0, y1, from, to, material);
        walls.add(mesh);
        if (glass) {
          mesh.castShadow = false;
          return;
        }
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), materials.edge);
        edges.position.copy(mesh.position);
        walls.add(edges);
      };
      let from = start;
      for (const o of [...(wall.open ?? [])].sort((a, b) => a.a - b.a)) {
        segment(from, o.a, 0, height);
        segment(o.a, o.b, 0, Math.min(o.y0, height));
        segment(o.a, o.b, o.y1, height);
        if (o.window && o.y1 <= height) segment(o.a, o.b, o.y0, o.y1, true);
        from = o.b;
      }
      segment(from, end, 0, height);
    }
  };
  buildWalls();

  // ── Furniture ──
  const furniture = new THREE.Group();
  scene.add(furniture);

  let seats = 0;
  for (const [x0, x1, z0, z1, back] of SOFAS) {
    const depth = 20;
    // The seat cushion stops short of the back.
    const cx0 = back === "W" ? x0 + depth : x0;
    const cx1 = back === "E" ? x1 - depth : x1;
    const cz0 = back === "N" ? z0 + depth : z0;
    const cz1 = back === "S" ? z1 - depth : z1;
    const [bx0, bx1, bz0, bz1] = {
      N: [x0, x1, z0, z0 + depth],
      S: [x0, x1, z1 - depth, z1],
      W: [x0, x0 + depth, z0, z1],
      E: [x1 - depth, x1, z0, z1],
    }[back];
    furniture.add(
      box(x0, x1, 0, 12, z0, z1, materials.black),
      box(cx0, cx1, 12, 44, cz0, cz1, materials.fabric, { round: 5 }),
      box(bx0, bx1, 12, 86, bz0, bz1, materials.fabricDark, { round: 5 }),
    );
    seats += Math.max(1, Math.floor((back === "N" || back === "S" ? x1 - x0 : z1 - z0) / SEAT));
  }

  for (const [x0, x1, z0, z1, height = 75] of TABLES) {
    furniture.add(box(x0, x1, height - 4, height, z0, z1, materials.wood, { round: 1.5 }));
    const inset = 7;
    for (const [x, z] of [[x0 + inset, z0 + inset], [x1 - inset, z0 + inset], [x0 + inset, z1 - inset], [x1 - inset, z1 - inset]]) {
      furniture.add(box(x - 2.5, x + 2.5, 0, height - 4, z - 2.5, z + 2.5, materials.black));
    }
  }

  // Pool table.
  {
    const { x0, x1, z0, z1 } = POOL;
    const top = 80;
    const rail = 12;
    for (const [x, z] of [[x0 + 22, z0 + 22], [x1 - 22, z0 + 22], [x0 + 22, z1 - 22], [x1 - 22, z1 - 22]]) {
      furniture.add(box(x - 8, x + 8, 0, 30, z - 8, z + 8, materials.woodDark));
    }
    const edge = { round: 2 };
    furniture.add(
      box(x0 + 10, x1 - 10, 30, top - 10, z0 + 10, z1 - 10, materials.woodDark),
      box(x0 + rail, x1 - rail, top - 10, top - 4, z0 + rail, z1 - rail, materials.felt),
      box(x0, x1, top - 10, top, z0, z0 + rail, materials.woodDark, edge),
      box(x0, x1, top - 10, top, z1 - rail, z1, materials.woodDark, edge),
      box(x0, x0 + rail, top - 10, top, z0 + rail, z1 - rail, materials.woodDark, edge),
      box(x1 - rail, x1, top - 10, top, z0 + rail, z1 - rail, materials.woodDark, edge),
    );
    const pocket = new THREE.CylinderGeometry(m(6), m(6), m(1), 16);
    const middle = (x0 + x1) / 2;
    for (const [x, z] of [
      [x0 + rail, z0 + rail],
      [middle, z0 + rail - 2],
      [x1 - rail, z0 + rail],
      [x0 + rail, z1 - rail],
      [middle, z1 - rail + 2],
      [x1 - rail, z1 - rail],
    ]) {
      furniture.add(at(pocket, materials.black, x, top - 3.9, z));
    }
    const ball = new THREE.SphereGeometry(m(2.9), 16, 12);
    const colours = [15909376, 1920982, 13708075, 6958003, 15760150, 1409085, 8003359, 1118481];
    const centre = (z0 + z1) / 2;
    const rack = x0 + (x1 - x0) * 0.68;
    let next = 0;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i <= row && next < colours.length; i++) {
        const mesh = at(ball, standard(colours[next++], 0.2), rack + row * 5.1, top - 4 + 2.9, centre + (i - row / 2) * 5.9);
        mesh.castShadow = true;
        furniture.add(mesh);
      }
    }
    furniture.add(at(ball, standard(16777215, 0.2), x0 + (x1 - x0) * 0.27, top - 4 + 2.9, centre));
  }

  // DJ desk, with its two LED strips facing the dance floor.
  const strip = materials.led.clone();
  {
    const { x0, x1, z0, z1 } = DJ_DESK;
    const top = 105;
    furniture.add(
      box(x0, x1, 0, top, z0, z1, materials.black, { round: 1 }),
      box(x0 - 0.6, x0, top - 16, top - 12, z0 + 4, z1 - 4, strip, { cast: false }),
      box(x0 - 0.6, x0, 8, 11, z0 + 4, z1 - 4, strip, { cast: false }),
    );
    const middle = (z0 + z1) / 2;
    const back = x0 + 35;
    const front = x0 + 80;
    const platter = new THREE.CylinderGeometry(m(10.5), m(10.5), m(1.5), 32);
    // Deck, mixer, deck.
    for (const [from, to, deck] of [
      [middle - 54, middle - 21, true],
      [middle - 16.5, middle + 16.5, false],
      [middle + 21, middle + 54, true],
    ] as const) {
      furniture.add(box(back, front, top, top + (deck ? 11 : 9), from, to, materials.gear, { round: 1 }));
      if (deck) furniture.add(at(platter, materials.metal, (back + front) / 2 + 4, top + 11.8, (from + to) / 2));
    }
    furniture.add(box(x0 + 40, x0 + 75, top, top + 2, middle + 62, middle + 95, materials.metal));
  }

  // Bar: the L-shaped counter, the back bar with its shelf of bottles, and the fridge.
  {
    furniture.add(
      box(20, 422, 0, 104, 480, 532, materials.woodDark),
      box(14, 424, 104, 109, 462, 536, materials.wood, { round: 1 }),
      box(402, 452, 0, 104, 582, 930, materials.woodDark),
      box(396, 458, 104, 109, 578, 934, materials.wood, { round: 1 }),
      box(0, 50, 0, 90, 560, 930, materials.black),
      box(0, 28, 150, 154, 580, 910, materials.wood),
      box(0, 62, 0, 88, 865, 930, materials.metal),
    );
    const bottle = new THREE.CylinderGeometry(m(3.5), m(3.5), m(28), 12);
    const colours = [2976301, 8014354, 13621728, 3810320, 2051450, 9116186];
    for (let i = 0; i < 18; i++) {
      const glass = standard(colours[i % colours.length], 0.15, { transparent: true, opacity: 0.85 });
      const mesh = at(bottle, glass, 14, 168, 595 + i * 17);
      mesh.castShadow = true;
      furniture.add(mesh);
    }
  }

  // ── Cue space ──
  const cue = new THREE.Group();
  cue.visible = false;
  scene.add(cue);
  {
    const [x0, x1, z0, z1] = [POOL.x0 - CUE_SPACE, POOL.x1 + CUE_SPACE, POOL.z0 - CUE_SPACE, POOL.z1 + CUE_SPACE];
    const area = new THREE.Mesh(
      new THREE.PlaneGeometry(m(x1 - x0), m(z1 - z0)),
      new THREE.MeshBasicMaterial({ color: 16742912, transparent: true, opacity: 0.18, depthWrite: false }),
    );
    area.rotation.x = -Math.PI / 2;
    area.position.set(m((x0 + x1) / 2), 0.012, m((z0 + z1) / 2));
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector3(m(x), 0.015, m(z)));
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners), new THREE.LineBasicMaterial({ color: 16742912 }));
    cue.add(area, outline);
  }

  // ── Name tags ──
  const danceArea = ((DANCE_FLOOR.x1 - DANCE_FLOOR.x0) * (DANCE_FLOOR.z1 - DANCE_FLOOR.z0)) / 1e4;
  const tags: CSS2DObject[] = [];
  const tag = (text: string, x: number, y: number, z: number, style: keyof typeof LABEL_STYLES, detail?: string) => {
    const element = document.createElement("div");
    element.className = `${LABEL} ${LABEL_STYLES[style]}`;
    element.textContent = text;
    if (detail) {
      const small = document.createElement("small");
      small.className = "block text-[11px] font-medium normal-case tracking-normal";
      small.textContent = detail;
      element.appendChild(small);
    }
    const object = new CSS2DObject(element);
    object.position.set(m(x), m(y), m(z));
    scene.add(object);
    tags.push(object);
  };
  tag(labels.danceFloor, 1625, 20, 240, "area", `≈ ${Math.round(danceArea)} m²`);
  tag(labels.bar, 215, 135, 715, "area");
  tag(labels.dj, (DJ_DESK.x0 + DJ_DESK.x1) / 2, 150, (DJ_DESK.z0 + DJ_DESK.z1) / 2, "spot");
  tag(labels.pool, (POOL.x0 + POOL.x1) / 2, 110, (POOL.z0 + POOL.z1) / 2, "spot");
  tag(labels.lounge, 660, 70, 730, "plain");
  tag(labels.entrance, -10, 130, 410, "door");
  tag(labels.corridorDoor, 225, 130, 956, "door");
  tag(labels.corridorDoor, 1105, 130, 956, "door");
  tag(labels.stairDoor, 1407, 130, 490, "door");

  // ── Daylight ──
  const sky = new THREE.HemisphereLight(16777215, 9076848, 1.1);
  const sun = new THREE.DirectionalLight(16774888, 1.7);
  sun.position.set(14, 22, 12);
  sun.target.position.set(11.5, 0, 4.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -4e-4;
  sun.shadow.normalBias = 0.02;
  scene.add(sky, sun, sun.target);

  // ── Party lights ──
  const party = new THREE.Group();
  party.visible = false;
  scene.add(party);
  // A cone with its tip at the origin, opening along +z, so `lookAt` aims it.
  const cone = new THREE.ConeGeometry(1, 1, 32, 1, true);
  cone.translate(0, -0.5, 0);
  cone.rotateX(-Math.PI / 2);
  const spots = SPOTS.map(({ at: [x, y, z], area }) => {
    const spot = new THREE.SpotLight(16777215, 0, 14, 0.2, 0.55, 1.2);
    spot.position.set(m(x), m(y), m(z));
    const lamp = box(x - 9, x + 9, y - 14, y + 10, z - 9, z + 9, materials.black, { cast: false });
    const beamMaterial = new THREE.MeshBasicMaterial({
      color: 16777215,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const beam = new THREE.Mesh(cone, beamMaterial);
    beam.position.copy(spot.position);
    party.add(spot, spot.target, lamp, beam);
    return { spot, beam, beamMaterial, area };
  });
  const discoBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.17, 3),
    standard(16777215, 0.12, { metalness: 1, flatShading: true }),
  );
  discoBall.position.set(m(1625), 2.18, m(240));
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.17), materials.black);
  cord.position.set(m(1625), 2.42, m(240));
  const glow = new THREE.PointLight(16777215, 0, 6, 1.5);
  glow.position.set(m(1625), 1.9, m(240));
  party.add(discoBall, cord, glow);

  let partying = false;
  const setParty = (on: boolean) => {
    partying = on;
    party.visible = on;
    sky.intensity = on ? 0.05 : 1.1;
    sun.intensity = on ? 0 : 1.7;
    scene.environmentIntensity = on ? 0.08 : 0.55;
    (scene.background as THREE.Color).copy(on ? NIGHT : DAY);
    planMaterial.opacity = on ? 0.06 : 0.95;
    materials.edge.opacity = on ? 0.12 : 0.45;
    for (const { spot } of spots) spot.intensity = on ? 45 : 0;
    glow.intensity = on ? 1.2 : 0;
    if (!on) materials.dance.emissive.setHex(0);
  };

  const apply = (options: SaxenOptions) => {
    setParty(options.party);
    if (options.lowWalls !== lowWalls) {
      lowWalls = options.lowWalls;
      buildWalls();
    }
    for (const t of tags) t.visible = options.labels;
    cue.visible = options.cueSpace;
    plan.visible = options.plan !== "none";
    if (options.plan !== "none") planMaterial.map = drawings[options.plan];
    for (const material of [materials.floor, materials.dance]) {
      if (material.transparent === options.xray) continue;
      material.transparent = options.xray;
      material.opacity = options.xray ? 0.15 : 1;
      material.depthWrite = !options.xray;
      material.needsUpdate = true;
    }
  };

  // ── Moving around ──
  let flight: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; start: number } | null = null;
  let walking = false;
  let yaw = 0;
  let pitch = 0;
  let drag: { x: number; y: number } | null = null;
  const held = new Set<string>();

  const stopWalking = () => {
    if (!walking) return false;
    walking = false;
    // Orbit around a point a few steps ahead, so the picture does not jump.
    const ahead = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    controls.target.copy(camera.position).addScaledVector(ahead, 3).setY(1);
    controls.enabled = true;
    return true;
  };

  const show = (view: SaxenView) => {
    if (view === "walk") {
      if (stopWalking()) {
        onView(null);
        return;
      }
      flight = null;
      walking = true;
      controls.enabled = false;
      camera.position.set(0.6, 1.7, 4.1);
      yaw = -Math.PI / 2;
      pitch = -0.05;
      camera.rotation.order = "YXZ";
    } else {
      stopWalking();
      flight = {
        p0: camera.position.clone(),
        t0: controls.target.clone(),
        p1: new THREE.Vector3(...VIEWS[view].position),
        t1: new THREE.Vector3(...VIEWS[view].target),
        start: performance.now(),
      };
    }
    onView(view);
  };

  const walk = (seconds: number) => {
    const ahead = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const step = new THREE.Vector3();
    if (held.has("KeyW") || held.has("ArrowUp")) step.add(ahead);
    if (held.has("KeyS") || held.has("ArrowDown")) step.sub(ahead);
    if (held.has("KeyD") || held.has("ArrowRight")) step.add(right);
    if (held.has("KeyA") || held.has("ArrowLeft")) step.sub(right);
    if (step.lengthSq()) camera.position.addScaledVector(step.normalize(), seconds * WALK_SPEED);
    // Stay inside the L-shaped room.
    const p = camera.position;
    p.z = Math.max(0.2, Math.min(p.x > 13.2 ? 4.65 : 9.3, p.z));
    p.x = Math.max(0.2, Math.min(p.z > 4.75 ? 13.1 : 22.85, p.x));
    camera.rotation.set(pitch, yaw, 0);
  };

  const move = (code: string, down: boolean) => {
    if (down) held.add(code);
    else held.delete(code);
  };

  const keyDown = (e: KeyboardEvent) => {
    move(e.code, true);
    if (e.code === "Escape" && stopWalking()) onView(null);
  };
  const keyUp = (e: KeyboardEvent) => move(e.code, false);
  // A key released while the window is elsewhere sends no keyup.
  const releaseAll = () => held.clear();
  const pointerDown = (e: PointerEvent) => {
    if (!walking) return;
    drag = { x: e.clientX, y: e.clientY };
    surface.setPointerCapture(e.pointerId);
  };
  const pointerMove = (e: PointerEvent) => {
    if (!walking || !drag) return;
    yaw -= (e.clientX - drag.x) * 0.004;
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - drag.y) * 0.004, -1.2, 1.2);
    drag = { x: e.clientX, y: e.clientY };
  };
  const pointerUp = () => {
    drag = null;
  };
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", releaseAll);
  surface.addEventListener("pointerdown", pointerDown);
  surface.addEventListener("pointermove", pointerMove);
  surface.addEventListener("pointerup", pointerUp);
  surface.addEventListener("pointercancel", pointerUp);

  const resize = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    overlay.setSize(w, h);
  });
  resize.observe(host);

  // ── Every frame ──
  const colour = new THREE.Color();
  const aim = new THREE.Vector3();
  let last = performance.now();
  let time = 0;
  let frame = 0;

  const lightShow = (seconds: number) => {
    const flash = Math.max(0, Math.cos(time * Math.PI * 2.1)) ** 6;
    spots.forEach(({ spot, beam, beamMaterial, area }, i) => {
      let x: number;
      let z: number;
      if (area === "floor") {
        x = 16.25 + 3.2 * Math.sin(time * 0.8 + i * 1.3);
        z = 2.4 + 1.7 * Math.cos(time * 1.15 + i * 2.1);
      } else if (area === "lounge") {
        x = 9.5 + 3 * Math.sin(time * 0.5);
        z = 6.5 + 1.6 * Math.cos(time * 0.7);
      } else {
        x = 6.5 + 4 * Math.sin(time * 0.45 + 1);
        z = 2.4 + 1.6 * Math.cos(time * 0.6);
      }
      spot.target.position.set(x, 0, z);
      colour.setHSL((time * 0.06 + i * 0.17) % 1, 1, 0.55);
      spot.color.copy(colour);
      beamMaterial.color.copy(colour);
      beamMaterial.opacity = 0.07 + 0.08 * flash;
      aim.set(x, 0, z);
      const length = spot.position.distanceTo(aim);
      const radius = length * Math.tan(spot.angle) * 0.8;
      beam.scale.set(radius, radius, length);
      beam.lookAt(aim);
    });
    discoBall.rotation.y += seconds * 0.6;
    colour.setHSL((time * 0.08) % 1, 1, 0.5);
    strip.color.copy(colour);
    materials.dance.emissive.copy(colour).multiplyScalar(0.03 + 0.06 * flash);
  };

  const tick = () => {
    const now = performance.now();
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += seconds;
    if (flight) {
      const t = Math.min(1, (now - flight.start) / FLIGHT_MS);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      camera.position.lerpVectors(flight.p0, flight.p1, eased);
      controls.target.lerpVectors(flight.t0, flight.t1, eased);
      if (t >= 1) flight = null;
    }
    if (walking) walk(seconds);
    else controls.update();
    if (partying) lightShow(seconds);
    renderer.render(scene, camera);
    overlay.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };
  tick();

  const dispose = () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    window.removeEventListener("keydown", keyDown);
    window.removeEventListener("keyup", keyUp);
    window.removeEventListener("blur", releaseAll);
    surface.removeEventListener("pointerdown", pointerDown);
    surface.removeEventListener("pointermove", pointerMove);
    surface.removeEventListener("pointerup", pointerUp);
    surface.removeEventListener("pointercancel", pointerUp);
    controls.dispose();
    disposeLinesAndMeshes(cue);
    disposeLinesAndMeshes(walls);
    disposeMeshes(scene);
    // Not all of these sit on a mesh at this moment (e.g. the line materials, or the LED template).
    Object.values(materials).forEach((material) => material.dispose());
    Object.values(drawings).forEach((texture) => texture.dispose());
    sun.dispose();
    spots.forEach(({ spot }) => spot.dispose());
    environment.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    surface.remove();
  };

  return {
    stats: { totalArea: Math.round(TOTAL_AREA), danceArea: Math.round(danceArea), seats },
    apply,
    show,
    move,
    dispose,
  };
}
