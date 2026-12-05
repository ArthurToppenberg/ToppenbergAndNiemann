// The truss editor's 3D view: place pieces on the floor or onto the open end of another piece,
// select them, drag them along one axis at a time, turn them and delete them. Joined pieces move as one, and a piece joined
// to nothing is red (the first one aside). When no piece touches the floor, the whole design can be
// moved down onto it. A piece being placed on the floor can be turned around all
// three axes with I J K L U O, and a snapped one spun around its joint with R; curved arrows show
// which way. A selected piece turns with the same keys and arrows, about its own middle, taking what is
// joined to it along; one that stood on the floor stays standing on it, and nothing turns through the floor.
// A selected piece that is joined to others can be detached: it alone moves a step sideways, clear of them.
// Turns that would leave the piece looking the same (its `alike` axes) are left out. A snapped
// piece with more than one kind of end numbers its free ends 1, 2, ...: pressing a number joins it by that
// end instead. Ends the piece's symmetry makes alike (both ends of a straight, a corner's two legs, a tee's
// two arms) count as one. The DJ booth always stands at the origin. The scene is in mm, y up.
// There are only as many of each piece to build with as the stock holds; a code with more loses the extras.
// The pieces are also given out as a short code (see `encodeDesign`), which tn app saves.
// Browser only; editor.tsx loads it with import().

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { TABLE_WIDTH, djTable } from "@app/stage";
import { buildRig } from "./engine";
import { Parts } from "./geometry";
import { person } from "./person";
import { TRUSS_PIECES, type TrussPiece } from "./pieces";
import { createRenderer, disposeMeshes, studioLights } from "./scene";
import { changesNothing, createTurnHints, turnAxis, type Joint, type Turn, type TurnKeys } from "./turn-hints";

/** How far behind the middle of the booth's table the person stands. */
const BOOTH_PERSON = 560;

const SIGNAL = "#f5c242";
const LOOSE = "#e5383b";
/** Free placement on the floor snaps to this grid, in mm. */
const GRID = 100;
/** How close to an open end the pointer has to be to snap onto it, in screen pixels. */
const SNAP_PX = 30;
/** A dragged piece moves in these steps (mm), and clicks onto an end it passes this close to. */
const DRAG_STEP = 50;
const DRAG_SNAP = 120;
/** How far (mm) a detached piece moves aside. Beyond DRAG_SNAP, so a drag doesn't click it straight back. */
const DETACH_STEP = 300;

export type EditorState = {
  tool: string | null;
  selected: boolean;
  /** The selected piece is joined to at least one other. */
  joined: boolean;
  /** There are pieces, and none of them touches the floor. */
  floating: boolean;
  /** How many more of each piece the stock allows, by piece id. */
  left: Record<string, number>;
  /** Every placed piece, as `encodeDesign` writes them: "" when there are none. */
  design: string;
};

export type MountedEditor = {
  /** An isometric picture of each piece, as an image URL by piece id. */
  previews: Record<string, string>;
  /** False if the starting design could not be built as written: unreadable, or more pieces than the stock holds. */
  complete: boolean;
  /** The piece the next click places, or null to only select. Placing it, or clicking a placed piece, drops it. */
  setTool: (id: string | null) => void;
  /**
   * Turns the piece about to be placed a quarter turn: "spin" when snapped onto an end, the others on the floor.
   * With nothing about to be placed, the others turn the selected piece and what is joined to it.
   */
  turn: (way: Turn) => void;
  /** Joins the snapped piece about to be placed by its free end numbered `n` (from 1) instead. */
  joinBy: (n: number) => void;
  /** Deletes the selected piece (the one with the arrows, not what is joined to it). */
  remove: () => void;
  /** Moves the selected piece alone sideways until it is joined to nothing. It stays selected. */
  detach: () => void;
  /** Moves all pieces straight down together until the lowest one stands on the floor. */
  ground: () => void;
  dispose: () => void;
};

type Placed = { uid: number; piece: TrussPiece; position: THREE.Vector3; quaternion: THREE.Quaternion };
type End = { position: THREE.Vector3; dir: THREE.Vector3 };

const vec = (v: readonly [number, number, number]) => new THREE.Vector3(...v);
const quarter = (axis: THREE.Vector3, turns: number) => new THREE.Quaternion().setFromAxisAngle(axis, (turns * Math.PI) / 2);
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** The 24 ways to turn a piece in quarter turns. */
const TURNS: THREE.Quaternion[] = [];
for (const x of [0, 1, 2, 3]) {
  for (const y of [0, 1, 2, 3]) {
    for (const z of [0, 1, 2, 3]) {
      const q = quarter(X, x).multiply(quarter(Y, y)).multiply(quarter(Z, z));
      if (!TURNS.some((t) => Math.abs(t.dot(q)) > 0.99)) TURNS.push(q);
    }
  }
}

/** The code's first byte, so a design saved today can still be read if the format changes. */
const DESIGN_VERSION = 2;

/**
 * Mixes bytes with a pseudo-random stream that each byte feeds into the next, forwards and then
 * backwards: a change anywhere changes the whole code, so even near-identical builds look unrelated.
 * `unscramble` undoes it.
 */
/** The stream's next state: the byte before is folded in, so once two codes differ they never fall back in step. */
const step = (state: number, prev: number) => (Math.imul(state ^ prev, 1103515245) + 12345) >>> 0;

function scramble(bytes: number[]): number[] {
  const out = [...bytes];
  for (const pass of [1, 2]) {
    let state = 0x5eed * pass;
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      state = step(state, prev);
      out[i] ^= state >>> 24;
      prev = out[i];
    }
    out.reverse();
  }
  return out;
}

function unscramble(bytes: number[]): number[] {
  const out = [...bytes];
  for (const pass of [2, 1]) {
    out.reverse();
    let state = 0x5eed * pass;
    let prev = 0;
    for (let i = 0; i < out.length; i++) {
      state = step(state, prev);
      const mixed = out[i];
      out[i] ^= state >>> 24;
      prev = mixed;
    }
  }
  return out;
}

/**
 * The pieces as a short URL-safe code that looks like a random string. Underneath: a version byte, then
 * per piece one byte for which piece and which of the 24 quarter turns it stands in, and its position in
 * whole mm as three zigzag varints. Scrambled, then base64url.
 */
function encodeDesign(pieces: Placed[]): string {
  if (!pieces.length) return "";
  const turnOf = (q: THREE.Quaternion) => TURNS.reduce((best, t, i) => (Math.abs(t.dot(q)) > Math.abs(TURNS[best].dot(q)) ? i : best), 0);
  const bytes = [DESIGN_VERSION];
  for (const p of pieces) {
    bytes.push(TRUSS_PIECES.indexOf(p.piece) * TURNS.length + turnOf(p.quaternion));
    for (const n of p.position.toArray().map(Math.round)) {
      let z = n < 0 ? -2 * n - 1 : 2 * n;
      for (; z >= 128; z = Math.floor(z / 128)) bytes.push((z % 128) | 128);
      bytes.push(z);
    }
  }
  return btoa(String.fromCharCode(...scramble(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The pieces in a code `encodeDesign` wrote. A code it can't read gives none; a cut-off one, those before the cut. */
function decodeDesign(code: string): Omit<Placed, "uid">[] {
  let bytes: number[];
  try {
    bytes = unscramble([...atob(code.replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0)));
  } catch {
    return [];
  }
  if (bytes[0] !== DESIGN_VERSION) return [];
  let i = 1;
  const varint = () => {
    let z = 0;
    for (let scale = 1; i < bytes.length; scale *= 128) {
      const b = bytes[i++];
      z += (b & 127) * scale;
      if (b < 128) return z % 2 ? -(z + 1) / 2 : z / 2;
    }
    return null;
  };
  const found: Omit<Placed, "uid">[] = [];
  while (i < bytes.length) {
    const kind = bytes[i++];
    const piece = TRUSS_PIECES[Math.floor(kind / TURNS.length)];
    const [x, y, z] = [varint(), varint(), varint()];
    if (!piece || x === null || y === null || z === null) break;
    found.push({ piece, position: new THREE.Vector3(x, y, z), quaternion: TURNS[kind % TURNS.length].clone() });
  }
  return found;
}

/** How to turn a piece so its end pointing `from` points `to`. */
function aim(from: THREE.Vector3, to: THREE.Vector3): THREE.Quaternion {
  // Of the ways that do, the most upright, so a piece keeps its natural way up.
  const score = (q: THREE.Quaternion) => Y.clone().applyQuaternion(q).y * 10 + Z.clone().applyQuaternion(q).z;
  return TURNS.filter((q) => from.clone().applyQuaternion(q).dot(to) > 0.99).sort((a, b) => score(b) - score(a))[0].clone();
}

/**
 * For each of a piece's ends, the first end it is interchangeable with. The quarter turns that map the
 * piece's ends onto themselves leave it looking the same, so ends they carry onto each other are alike.
 */
function sameEnds(piece: TrussPiece): number[] {
  const ports = piece.ports.map((p) => ({ at: vec(p.at), dir: vec(p.dir) }));
  const find = (at: THREE.Vector3, dir: THREE.Vector3) => ports.findIndex((p) => p.at.distanceTo(at) < 1 && p.dir.dot(dir) > 0.99);
  const same = ports.map((_, i) => i);
  for (const q of TURNS) {
    const to = ports.map((p) => find(p.at.clone().applyQuaternion(q), p.dir.clone().applyQuaternion(q)));
    if (!to.includes(-1)) to.forEach((j, i) => (same[i] = Math.min(same[i], j)));
  }
  return same;
}

/** The ends a piece joined by end `by` could be joined by instead: one of each kind but the joined one's. */
function otherEnds(piece: TrussPiece, by: number): number[] {
  const same = sameEnds(piece);
  return same.flatMap((s, i) => (s === i && s !== same[by] ? [i] : []));
}

const PREVIEW = { w: 192, h: 128 };
/** The smallest width a preview covers, in mm, so the short pieces keep their sizes relative to each other. */
const PREVIEW_SPAN = 900;

/** Draws each piece on its own, seen isometrically, on a transparent background. */
function drawPreviews(): Record<string, string> {
  const renderer = createRenderer({ alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(PREVIEW.w, PREVIEW.h, false);
  const scene = new THREE.Scene();
  scene.add(...studioLights());
  const aspect = PREVIEW.w / PREVIEW.h;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000);
  const previews: Record<string, string> = {};
  for (const piece of TRUSS_PIECES) {
    const model = buildRig([piece.part]);
    scene.add(model);
    const box = new THREE.Box3().setFromObject(model);
    const centre = box.getCenter(new THREE.Vector3());
    // Isometric: the same angle to all three axes.
    camera.position.set(1, 1, 1).setLength(8000).add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    // Fit the corners of the piece's box, as the camera sees them.
    let halfW = PREVIEW_SPAN / 2;
    let halfH = halfW / aspect;
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const v = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          halfW = Math.max(halfW, Math.abs(v.x), Math.abs(v.y) * aspect);
          halfH = halfW / aspect;
        }
      }
    }
    Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    previews[piece.id] = renderer.domElement.toDataURL();
    scene.remove(model);
    disposeMeshes(model);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return previews;
}

/**
 * `stock` is how many of each piece there are, by piece name.
 * `keys` are the arrow-key icons: the editor moves them to the arrowheads and shows or hides them.
 * `numbers` are the icons for keys 1, 2, ..., which it puts by the free ends of a snapped piece the same way.
 * `design` is a code from `EditorState.design` to start with, e.g. a saved one.
 */
export function mountEditor(
  host: HTMLElement,
  stock: Record<string, number>,
  keys: TurnKeys,
  numbers: HTMLElement[],
  onChange: (state: EditorState) => void,
  design = "",
): MountedEditor {
  const renderer = createRenderer();
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.add(...studioLights(), new THREE.GridHelper(20000, 40, "#5a4f33", "#2c2718"));

  // The DJ booth is always there, in the middle of the grid. Its model stands behind a rig's front,
  // so move it forward until its middle is on the origin. Not part of `rig`: it can't be selected.
  const booth = buildRig([djTable("dj", -TABLE_WIDTH / 2)]);
  const middle = new THREE.Box3().setFromObject(booth).getCenter(new THREE.Vector3());
  booth.position.set(-middle.x, 0, -middle.z);
  scene.add(booth);
  // A person of 1.80 m stands in the booth behind the table, for scale. Added after the booth is
  // centred, so the table stays on the origin.
  const dj = new Parts();
  person(dj);
  const figure = new THREE.Group().add(...dj.meshes());
  figure.position.set(middle.x, 0, middle.z - BOOTH_PERSON);
  booth.add(figure);

  const camera = new THREE.PerspectiveCamera(40, 1, 50, 200000);
  camera.position.set(-3500, 3500, 6500);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 800, 0);
  controls.minDistance = 800;
  controls.maxDistance = 30000;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;

  // The selected piece gets three arrows, one per axis, to drag it by. Made before this file's own
  // pointer listeners, so `gizmo.axis` already says whether a press landed on an arrow.
  const gizmo = new TransformControls(camera, canvas);
  Object.assign(gizmo, { showXY: false, showYZ: false, showXZ: false });
  scene.add(gizmo.getHelper());
  gizmo.addEventListener("dragging-changed", (e) => {
    controls.enabled = !e.value;
  });

  // The middle of a selected straight section, shown through the truss.
  const centre = new THREE.Mesh(
    new THREE.SphereGeometry(55, 16, 12),
    new THREE.MeshBasicMaterial({ color: "#ff2d6f", depthTest: false, transparent: true }),
  );
  centre.renderOrder = 1;

  // Each piece's meshes are built once; copies in the scene share their geometry and materials.
  const templates = new Map<string, { group: THREE.Group; box: THREE.Box3 }>();
  for (const piece of TRUSS_PIECES) {
    const group = buildRig([piece.part]);
    templates.set(piece.id, { group, box: new THREE.Box3().setFromObject(group) });
  }
  const copy = (piece: TrussPiece) => templates.get(piece.id)!.group.clone();

  const rig = new THREE.Group();
  const markers = new THREE.Group();
  scene.add(rig, markers);

  const ghostMaterial = new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.4, depthWrite: false });
  const markerGeometry = new THREE.SphereGeometry(70, 16, 12);
  const markerMaterial = new THREE.MeshBasicMaterial({ color: SIGNAL, depthTest: false, transparent: true, opacity: 0.85 });
  const looseMaterial = new THREE.MeshStandardMaterial({ color: LOOSE, emissive: LOOSE, emissiveIntensity: 0.35 });
  // The selected piece turns bright yellow, in a white box that shows through whatever is in front. What is
  // joined to it (and moves with it) turns a duller yellow.
  const selectedMaterial = new THREE.MeshStandardMaterial({ color: SIGNAL, emissive: SIGNAL, emissiveIntensity: 0.6 });
  const joinedMaterial = new THREE.MeshStandardMaterial({ color: "#8a6d24", roughness: 0.6 });
  const outline = new THREE.Box3Helper(new THREE.Box3(), "#ffffff");
  Object.assign(outline.material, { depthTest: false, transparent: true });
  const paint = (group: THREE.Group, material: THREE.Material) =>
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.material = material;
    });

  let pieces: Placed[] = [];
  /** How many more of a piece there are to build with. */
  const leftOf = (piece: TrussPiece) => (stock[piece.name] ?? 0) - pieces.filter((p) => p.piece === piece).length;
  for (const p of decodeDesign(design)) {
    if (leftOf(p.piece) > 0) pieces.push({ ...p, uid: pieces.length + 1 });
  }
  const complete = encodeDesign(pieces) === design;
  let nextUid = pieces.length + 1;
  let tool: TrussPiece | null = null;
  let selected: number | null = null;
  let pointer: { x: number; y: number } | null = null;
  let ghost: THREE.Group | null = null;
  /** How the new piece is turned when it stands on the floor. */
  const turned = new THREE.Quaternion();
  /** Quarter turns of a snapped piece around its joint. */
  let spins = 0;
  /** Which of its ends a snapped piece is joined by. */
  let by = 0;
  /** Where a click would put the new piece; `joint` when that is onto an open end. */
  let target: { position: THREE.Vector3; quaternion: THREE.Quaternion; joint: Joint | null } | null = null;

  const hints = createTurnHints(camera, keys);
  scene.add(hints.object);

  /** The selected piece's mesh, when nothing is about to be placed, and the turns that would change nothing for it. */
  let turning: { mesh: THREE.Object3D; alike: THREE.Vector3[] } | null = null;

  /** The new piece's `alike` axes, the way it is about to be placed; else the selected piece's. */
  const alike = () =>
    tool && target ? (tool.alike ?? []).map((a) => vec(a).applyQuaternion(target!.quaternion)) : (turning?.alike ?? []);

  const render = () => {
    camera.updateMatrixWorld();
    // The turn arrows follow the piece about to be placed (or else the selected one), and the camera.
    const free = ghost && target && !target.joint ? ghost : tool ? null : (turning?.mesh ?? null);
    hints.update(free, target?.joint ?? null, alike(), canvas.clientWidth, canvas.clientHeight);
    // The numbers by the ends it could be joined by instead, just past each end.
    const others = tool && target?.joint ? otherEnds(tool, by) : [];
    numbers.forEach((key, n) => {
      const port = tool?.ports[others[n]];
      const s = port && toScreen(vec(port.at).addScaledVector(vec(port.dir), 180).applyQuaternion(target!.quaternion).add(target!.position));
      key.style.display = s && !s.behind ? "flex" : "none";
      if (s) key.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%)`;
    });
    renderer.render(scene, camera);
  };

  const endsOf = (p: Placed): End[] =>
    p.piece.ports.map((port) => ({
      position: vec(port.at).applyQuaternion(p.quaternion).add(p.position),
      dir: vec(port.dir).applyQuaternion(p.quaternion),
    }));

  /** Two ends are joined when they meet face to face. */
  const joins = (a: End, b: End) => a.position.distanceTo(b.position) < 5 && a.dir.dot(b.dir) < -0.9;

  const openEnds = (among: Placed[] = pieces): End[] => {
    const all = among.flatMap(endsOf);
    return all.filter(
      (a) =>
        // An end facing down into the floor has no room for anything.
        !(a.position.y < 5 && a.dir.y < -0.9) && !all.some((b) => joins(a, b)),
    );
  };

  /** The piece and everything joined to it, directly or through other pieces. */
  const assemblyOf = (first: Placed): Set<Placed> => {
    const found = new Set([first]);
    // A set also visits what is added to it while looping.
    for (const piece of found) {
      const ends = endsOf(piece);
      for (const other of pieces) {
        if (!found.has(other) && endsOf(other).some((b) => ends.some((a) => joins(a, b)))) found.add(other);
      }
    }
    return found;
  };

  const toScreen = (v: THREE.Vector3) => {
    const p = v.clone().project(camera);
    return { x: ((p.x + 1) / 2) * canvas.clientWidth, y: ((1 - p.y) / 2) * canvas.clientHeight, behind: p.z > 1 };
  };

  const raycaster = new THREE.Raycaster();
  const rayAt = ({ x, y }: { x: number; y: number }) => {
    raycaster.setFromCamera(new THREE.Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2), camera);
    return raycaster;
  };

  /** The open end under the pointer, if any. */
  const endAt = (at: { x: number; y: number }): End | undefined => {
    let near: End | undefined;
    let nearest = SNAP_PX;
    for (const open of openEnds()) {
      const s = toScreen(open.position);
      const d = Math.hypot(s.x - at.x, s.y - at.y);
      if (!s.behind && d < nearest) [near, nearest] = [open, d];
    }
    return near;
  };

  /** The placed piece under the pointer. Tested against each piece's box: the truss itself is mostly gaps. */
  const pieceAt = (at: { x: number; y: number }): number | null => {
    const { ray } = rayAt(at);
    let found: number | null = null;
    let nearest = Infinity;
    for (const group of rig.children) {
      group.updateMatrixWorld();
      const local = ray.clone().applyMatrix4(group.matrixWorld.clone().invert());
      const hit = local.intersectBox(templates.get(group.userData.piece)!.box, new THREE.Vector3());
      const d = hit ? hit.distanceTo(local.origin) : Infinity;
      if (d < nearest) [found, nearest] = [group.userData.uid, d];
    }
    return found;
  };

  const placement = (piece: TrussPiece, at: { x: number; y: number }) => {
    // Onto the open end under the pointer...
    const near = endAt(at);
    if (near) {
      const port = piece.ports[by];
      const axis = near.dir.clone().negate().round();
      const quaternion = quarter(axis, spins % 4).multiply(aim(vec(port.dir), axis));
      const position = near.position.clone().sub(vec(port.at).applyQuaternion(quaternion));
      return { position, quaternion, joint: { at: near.position, axis } };
    }
    // ...otherwise standing on the floor.
    const hit = rayAt(at).ray.intersectPlane(new THREE.Plane(Y, 0), new THREE.Vector3());
    if (!hit || hit.length() > 15000) return null;
    const { min } = templates.get(piece.id)!.box.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(turned));
    const position = new THREE.Vector3(Math.round(hit.x / GRID) * GRID, -min.y, Math.round(hit.z / GRID) * GRID);
    return { position, quaternion: turned.clone(), joint: null };
  };

  const updateGhost = () => {
    // Over a placed piece (and no open end) a click selects it, so nothing is about to be placed.
    target = tool && pointer && (endAt(pointer) || pieceAt(pointer) === null) ? placement(tool, pointer) : null;
    if (ghost) {
      ghost.visible = target !== null;
      if (target) {
        ghost.position.copy(target.position);
        ghost.quaternion.copy(target.quaternion);
      }
    }
    render();
  };

  const meshesOf = (among: Set<Placed>) => {
    const uids = new Set([...among].map((p) => p.uid));
    return rig.children.filter((mesh) => uids.has(mesh.userData.uid));
  };

  /** Fits the white box around a piece. */
  const frame = (mesh: THREE.Object3D) => outline.box.setFromObject(mesh).expandByScalar(40);

  /** Redraws everything that depends on the pieces, the tool or the selection. */
  const refresh = () => {
    gizmo.detach();
    rig.clear();
    outline.removeFromParent();
    centre.removeFromParent();
    turning = null;
    const chosen = pieces.find((p) => p.uid === selected);
    const assembly = chosen ? assemblyOf(chosen) : new Set<Placed>();
    pieces.forEach((p, i) => {
      const group = copy(p.piece);
      group.position.copy(p.position);
      group.quaternion.copy(p.quaternion);
      group.userData = { uid: p.uid, piece: p.piece.id };
      rig.add(group);
      if (p === chosen) paint(group, selectedMaterial);
      else if (assembly.has(p)) paint(group, joinedMaterial);
      else if (i > 0 && assemblyOf(p).size === 1) paint(group, looseMaterial);
      // The box, the arrows and the centre point sit on the piece that was clicked.
      if (p === chosen) {
        frame(group);
        scene.add(outline);
        gizmo.attach(group);
        // A piece turning on its own skips the turns that leave it looking the same; with others joined, none do.
        const own = assembly.size === 1 ? (p.piece.alike ?? []).map((a) => vec(a).applyQuaternion(p.quaternion)) : [];
        turning = { mesh: group, alike: own };
        if (p.piece.part.kind === "straight") {
          centre.position.copy(p.position);
          scene.add(centre);
        }
      }
    });
    markers.clear();
    if (tool) {
      for (const open of openEnds()) {
        const marker = new THREE.Mesh(markerGeometry, markerMaterial);
        marker.position.copy(open.position);
        markers.add(marker);
      }
    }
    onChange({
      tool: tool?.id ?? null,
      selected: selected !== null,
      joined: assembly.size > 1,
      floating: pieces.length > 0 && heightOf(pieces) >= 5,
      left: Object.fromEntries(TRUSS_PIECES.map((p) => [p.id, leftOf(p)])),
      design: encodeDesign(pieces),
    });
    updateGhost();
  };

  const arm = (next: TrussPiece | null) => {
    // None left of it: nothing to place.
    tool = next && leftOf(next) > 0 ? next : null;
    turned.identity();
    spins = 0;
    by = 0;
    ghost?.removeFromParent();
    ghost = null;
    if (tool) {
      ghost = copy(tool);
      paint(ghost, ghostMaterial);
      scene.add(ghost);
    }
  };

  // Dragging an arrow moves the clicked piece and all joined to it. Noted when the drag starts: where
  // each of them was (so they move in whole steps from there) and what they could join.
  let drag: {
    from: THREE.Vector3;
    moving: Set<Placed>;
    meshes: { mesh: THREE.Object3D; from: THREE.Vector3 }[];
    mine: End[];
    others: End[];
    /** The lowest point of what is moving, in mm above the floor. */
    bottom: number;
  } | null = null;

  const bottomOf = (p: Placed) =>
    p.position.y + templates.get(p.piece.id)!.box.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(p.quaternion)).min.y;

  /** The lowest point of several pieces, in mm above the floor. */
  const heightOf = (among: Iterable<Placed>) => Math.min(...Array.from(among, bottomOf));

  gizmo.addEventListener("mouseDown", () => {
    const chosen = pieces.find((p) => p.uid === selected);
    if (!chosen || !gizmo.object) return;
    const moving = assemblyOf(chosen);
    drag = {
      from: gizmo.object.position.clone(),
      moving,
      meshes: meshesOf(moving).map((mesh) => ({ mesh, from: mesh.position.clone() })),
      mine: openEnds([...moving]),
      others: openEnds(pieces.filter((p) => !moving.has(p))),
      bottom: heightOf(moving),
    };
  });
  gizmo.addEventListener("objectChange", () => {
    const anchor = gizmo.object;
    if (!drag || !anchor || !gizmo.axis) return;
    const k = gizmo.axis.toLowerCase() as "x" | "y" | "z";
    const raw = anchor.position[k] - drag.from[k];
    let delta = Math.round(raw / DRAG_STEP) * DRAG_STEP;
    // Onto an end it can join, if moving along this axis alone gets it there.
    let nearest = DRAG_SNAP;
    for (const mine of drag.mine) {
      for (const other of drag.others) {
        const gap = other.position.clone().sub(mine.position);
        gap[k] -= raw;
        const along = gap[k];
        gap[k] = 0;
        if (mine.dir.dot(other.dir) < -0.9 && gap.length() < 5 && Math.abs(along) < nearest) {
          nearest = Math.abs(along);
          delta = raw + along;
        }
      }
    }
    // Not down through the floor.
    if (k === "y") delta = Math.max(delta, Math.min(0, -drag.bottom));
    for (const { mesh, from } of drag.meshes) {
      mesh.position.copy(from);
      mesh.position[k] += delta;
    }
    frame(anchor);
    centre.position.copy(anchor.position);
    render();
  });
  gizmo.addEventListener("mouseUp", () => {
    const offset = drag && gizmo.object?.position.clone().sub(drag.from);
    if (drag && offset && offset.length() > 0.5) {
      const { moving } = drag;
      pieces = pieces.map((p) => (moving.has(p) ? { ...p, position: p.position.clone().add(offset) } : p));
      refresh();
    }
    drag = null;
  });
  gizmo.addEventListener("change", render);

  /** Turns the selected piece and all joined to it a quarter turn about the piece's middle. */
  const turnSelected = (way: Exclude<Turn, "spin">) => {
    const chosen = pieces.find((p) => p.uid === selected);
    const axis = turnAxis(way, null);
    // Not mid-drag: the arrows are holding the piece.
    if (drag || !chosen || !axis || changesNothing(axis, turning?.alike ?? [])) return;
    const moving = assemblyOf(chosen);
    const before = heightOf(moving);
    const q = hints.rotation(way);
    const pivot = chosen.position;
    const turnedPieces = [...moving].map((p) => ({
      ...p,
      position: p.position.clone().sub(pivot).applyQuaternion(q).add(pivot),
      quaternion: q.clone().multiply(p.quaternion).normalize(),
    }));
    // Standing on the floor before: standing on it after. Otherwise only kept out of it.
    const after = heightOf(turnedPieces);
    const lift = Math.abs(before) < 5 ? -after : Math.max(0, -after);
    for (const p of turnedPieces) p.position.y += lift;
    pieces = pieces.map((p) => turnedPieces.find((t) => t.uid === p.uid) ?? p);
    refresh();
  };

  const detachSelected = () => {
    const chosen = pieces.find((p) => p.uid === selected);
    // Not mid-drag: the arrows are holding the piece.
    if (drag || !chosen || assemblyOf(chosen).size === 1) return;
    const others = pieces.filter((p) => p !== chosen);
    const theirs = others.flatMap(endsOf);
    const held = endsOf(chosen).filter((a) => theirs.some((b) => joins(a, b)));
    // Sideways, so it stays at its height: away from the ends it is held by...
    const away = held.reduce((sum, end) => sum.sub(end.dir), new THREE.Vector3()).setY(0).round();
    if (Math.abs(away.x) > Math.abs(away.z)) away.set(Math.sign(away.x), 0, 0);
    else away.set(0, 0, Math.sign(away.z));
    // ...or, when those pull evenly or only up and down, across them.
    if (away.lengthSq() === 0) away.copy(held.some((end) => Math.abs(end.dir.z) > 0.9) ? X : Z);
    // The other way, or further, if that would only join it to something else.
    for (let distance = DETACH_STEP; ; distance += DETACH_STEP) {
      for (const sign of [1, -1]) {
        const moved = { ...chosen, position: chosen.position.clone().addScaledVector(away, sign * distance) };
        if (endsOf(moved).some((a) => theirs.some((b) => joins(a, b)))) continue;
        pieces = pieces.map((p) => (p === chosen ? moved : p));
        refresh();
        return;
      }
    }
  };

  const click = (at: { x: number; y: number }) => {
    const hit = pieceAt(at);
    // A click on a placed piece selects it; on an open end, an armed tool wins.
    if (hit !== null && !(tool && endAt(at))) {
      arm(null);
      selected = hit;
      refresh();
    } else if (tool) {
      pointer = at;
      updateGhost();
      if (!target) return;
      const { position, quaternion } = target;
      // A second click on the same spot would hide one piece inside another.
      if (pieces.some((p) => p.piece === tool && p.position.distanceTo(position) < 5)) return;
      pieces = [...pieces, { uid: nextUid++, piece: tool, position, quaternion }];
      // One piece per pick: the tool is put down again, and nothing is selected.
      arm(null);
      selected = null;
      refresh();
    } else {
      selected = null;
      refresh();
    }
  };

  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  // A press that barely moves is a click; anything else turns or pans the camera.
  let press: { id: number; x: number; y: number } | null = null;
  const down = (e: PointerEvent) => {
    // A press on an arrow belongs to the drag, not to selecting or placing.
    press = e.isPrimary && e.button === 0 && !gizmo.axis ? { id: e.pointerId, ...local(e) } : null;
  };
  const move = (e: PointerEvent) => {
    pointer = local(e);
    if (tool) updateGhost();
  };
  const up = (e: PointerEvent) => {
    const at = local(e);
    if (press?.id === e.pointerId && Math.hypot(at.x - press.x, at.y - press.y) < 6) click(at);
    press = null;
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer = null;
    updateGhost();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointerleave", leave);
  controls.addEventListener("change", render);

  const resize = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  });
  resize.observe(host);
  controls.update();
  refresh();

  return {
    previews: drawPreviews(),
    complete,
    turn(way) {
      if (!tool) {
        if (way !== "spin") turnSelected(way);
        return;
      }
      if (!target || (way === "spin") !== (target.joint !== null)) return;
      const axis = turnAxis(way, target.joint);
      if (!axis || changesNothing(axis, alike())) return;
      if (way === "spin") spins++;
      else turned.premultiply(hints.rotation(way));
      updateGhost();
    },
    joinBy(n) {
      if (!tool || !target?.joint) return;
      const end = otherEnds(tool, by)[n - 1];
      if (end === undefined) return;
      by = end;
      spins = 0;
      updateGhost();
    },
    remove() {
      if (selected === null) return;
      pieces = pieces.filter((p) => p.uid !== selected);
      selected = null;
      refresh();
    },
    detach: detachSelected,
    ground() {
      // Not mid-drag: the arrows are holding the piece.
      if (drag || !pieces.length) return;
      const drop = new THREE.Vector3(0, heightOf(pieces), 0);
      pieces = pieces.map((p) => ({ ...p, position: p.position.clone().sub(drop) }));
      refresh();
    },
    setTool(id) {
      arm(TRUSS_PIECES.find((p) => p.id === id) ?? null);
      selected = null;
      refresh();
    },
    dispose() {
      resize.disconnect();
      controls.dispose();
      gizmo.dispose();
      hints.dispose();
      disposeMeshes(centre);
      for (const { group } of templates.values()) disposeMeshes(group);
      disposeMeshes(booth);
      markerGeometry.dispose();
      markerMaterial.dispose();
      ghostMaterial.dispose();
      selectedMaterial.dispose();
      looseMaterial.dispose();
      joinedMaterial.dispose();
      outline.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
