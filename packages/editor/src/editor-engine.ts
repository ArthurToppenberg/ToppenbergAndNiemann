// The truss editor's 3D view: place pieces on the floor or onto the open end of another piece,
// select them, drag them along one axis at a time, turn them and delete them. Joined pieces move as one, and a piece joined
// to nothing is red (the first one aside). When no piece touches the floor, the whole design can be
// moved down onto it. A piece being placed on the floor can be turned around all
// three axes with I J K L U O, and a snapped one spun around its joint with R; curved arrows show
// which way. A selected piece turns with the same keys and arrows, about its own middle, taking what is
// joined to it along; one that stood on the floor stays standing on it, and nothing turns through the floor.
// Shift makes it a 15° step about the vertical (J and L). A selected light that is clamped on a section only
// swings round the tube it hangs on, by the keys for the way that tube runs: 90°, or 15° with Shift. It stops
// before it would go into the truss, or the floor.
// A selected piece that is joined to others can be detached: it alone moves a step sideways, clear of them.
// Turns that would leave the piece looking the same (its `alike` axes) are left out. A snapped
// piece with more than one kind of end numbers its free ends 1, 2, ...: pressing a number joins it by that
// end instead. Ends the piece's symmetry makes alike (both ends of a straight, a corner's two legs, a tee's
// two arms) count as one. Objects (the DJ booth, the Europallet) join to nothing: they stand on the floor, and are placed,
// moved, turned and deleted like the other pieces. The scene is in mm, y up.
// There are only as many of each piece to build with as the stock holds; a saved design with more loses the extras.
// A light placed by pointing at the side of a straight section clamps onto it, R taking it round the section;
// elsewhere it stands on the floor on its brackets. The lights on a section move and turn with it.
// The truss is given out as `TrussData`, the lights as `LightsData` and the objects as `ObjectsData`, which tn app saves.
// Browser only; editor.tsx loads it with import().
//
// This file holds what is on screen and what the pointer and keys do. How pieces fit together is in
// joining.ts, the drag arrows in dragging.ts, the scene in drawing.ts and what is saved in design.ts.

import * as THREE from "three";
import type { LightsData } from "@app/fixtures";
import type { ObjectsData } from "@app/objects";
import type { TrussData } from "@app/truss";
import { PIECES, X, Y, Z, isLight, isObject, isTruss, newId, posed, quarter, restoreDesign, restoreLights, restoreObjects, squared, stockLeft, swingOf, toData, toLights, toObjects, yawBy, yawOf, type Piece, type Placed } from "./design";
import { createDragging } from "./dragging";
import { rememberCamera } from "./camera-memory";
import { createModels, createView, drawPreviews } from "./drawing";
import { assemblyOf, clampedOn, detached, movedWith, ontoEnd, ontoTruss, openEnds, otherEnds, vec, type End } from "./joining";
import { isItsOwnMirror, mirrorOf, samePose, twinOf, withTwins } from "./mirror";
import { changesNothing, createTurnHints, turnAxis, type Joint, type Turn, type TurnKeys } from "./turn-hints";

/** Free placement on the floor snaps to this grid, in mm. */
const GRID = 100;
/** How close to an open end the pointer has to be to snap onto it, in screen pixels. */
const SNAP_PX = 30;
/** The step of a turn or tilt with Shift, in degrees. */
const FINE_STEP = 15;

export type EditorState = {
  tool: string | null;
  selected: boolean;
  /** The selected piece is joined to at least one other. */
  joined: boolean;
  /** There are pieces, and none of them touches the floor. */
  floating: boolean;
  /** How many more of each piece the stock allows, by piece id. */
  left: Record<string, number>;
  /** Every placed truss piece, as it is saved. */
  design: TrussData;
  /** Every placed light, as it is saved. */
  lights: LightsData;
  /** Every placed object, as it is saved. */
  objects: ObjectsData;
  /** Why the last piece could not be placed with the mirror on, and the name of that piece. */
  blocked: { why: "stock" | "middle"; piece: string } | null;
};

export type MountedEditor = {
  /** An isometric picture of each piece, as an image URL by piece id. */
  previews: Record<string, string>;
  /** False if the starting design could not be built as saved: unreadable, an unknown piece, or more pieces than the stock holds. */
  complete: boolean;
  /** The same for the starting lights. */
  lightsComplete: boolean;
  /** The same for the starting objects. */
  objectsComplete: boolean;
  /** The piece the next click places, or null to only select. Placing it, or clicking a placed piece, drops it. */
  setTool: (id: string | null) => void;
  /**
   * Turns the piece about to be placed a quarter turn: "spin" when snapped onto an end, the others on the floor.
   * With nothing about to be placed, the others turn the selected piece and what moves with it, or swing a
   * clamped light round its tube. `fine` makes it a 15° step; unclamped, only "left" and "right" have one.
   */
  turn: (way: Turn, fine?: boolean) => void;
  /** Joins the snapped piece about to be placed by its free end numbered `n` (from 1) instead. */
  joinBy: (n: number) => void;
  /** Deletes the selected piece (the one with the arrows, not what is joined to it). */
  remove: () => void;
  /** Moves the selected piece alone sideways until it is joined to nothing. It stays selected. */
  detach: () => void;
  /** Moves the truss and the lights straight down together until the lowest one stands on the floor. */
  ground: () => void;
  /**
   * Turns the mirror on or off. While it is on, a piece placed on one side of the DJ is placed on the other too, and
   * moving, turning or deleting a piece does the same to its mirror image. Pieces that stand without one are left alone.
   */
  setMirror: (on: boolean) => void;
  /**
   * Once: gives every piece that has no mirror image one, so the stage is the same on both sides of the DJ. Nothing is
   * removed or moved. If the stock can't build all the copies, or one would stand in its piece, none are made.
   */
  mirrorAll: () => void;
  /** Shows or hides a grey box where each emitter of the placed lights is. Off to begin with. */
  showEmitters: (on: boolean) => void;
  /** What the emitters glow: the level (0-255) of each channel of each placed light, in its profile's order, by the light's id. A light that isn't in it is grey. */
  setLevels: (levels: Record<string, number[]>) => void;
  dispose: () => void;
};

/**
 * `stock` is how many of each piece there are, by piece id.
 * `keys` are the arrow-key icons: the editor moves them to the arrowheads and shows or hides them.
 * `numbers` are the icons for keys 1, 2, ..., which it puts by the free ends of a snapped piece the same way.
 * `design`, `lights` and `objects` are what to start with, e.g. a saved `EditorState.design`, `.lights` and `.objects`.
 */
export function mountEditor(
  host: HTMLElement,
  stock: Record<string, number>,
  keys: TurnKeys,
  numbers: HTMLElement[],
  onChange: (state: EditorState) => void,
  design: TrussData = { pieces: [] },
  lights: LightsData = { fixtures: [] },
  objects: ObjectsData = { objects: [] },
): MountedEditor {
  const view = createView(host);
  const { canvas, scene, camera, controls, toScreen } = view;
  rememberCamera("tn-app:camera:editor", camera, controls);

  // Made before this file's own pointer listeners, so `dragging.hovering()` already says whether a press
  // landed on an arrow.
  const dragging = createDragging(view, {
    start() {
      const chosen = pieces.find((p) => p.id === selected);
      if (!chosen) return null;
      const moving = movedWith(chosen, pieces);
      return {
        moving,
        meshes: models.meshesOf(moving),
        mine: openEnds([...moving]),
        others: openEnds(pieces.filter((p) => !moving.has(p))),
        bottom: models.heightOf(moving),
      };
    },
    moved(anchor) {
      models.follow(anchor);
      render();
    },
    drop(moving, offset) {
      update(pieces.map((p) => (moving.has(p) ? { ...p, position: p.position.clone().add(offset) } : p)));
    },
    changed: () => render(),
  });

  const models = createModels(scene);

  const truss = restoreDesign(design, stock);
  const lit = restoreLights(lights, stock);
  const standing = restoreObjects(objects, stock);
  let pieces = [...truss.pieces, ...lit.pieces, ...standing.pieces];
  /** How many more of a piece there are to build with. */
  const leftOf = (piece: Piece) => stockLeft(stock, pieces, piece);
  let tool: Piece | null = null;
  let mirroring = false;
  let blocked: EditorState["blocked"] = null;
  /** Puts `next` in place of the pieces; with the mirror on, the mirror image of each piece that moved follows it. */
  const update = (next: Placed[]) => {
    blocked = null;
    pieces = mirroring ? withTwins(pieces, next) : next;
    refresh();
  };
  let selected: string | null = null;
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

  /**
   * The selected piece's mesh, when nothing is about to be placed, and the turns that would change nothing for
   * it. Its quarter turns are about its own axes before its yaw, so `alike` is in that frame.
   */
  let turning: { mesh: THREE.Object3D; alike: THREE.Vector3[] } | null = null;

  /** The new piece's `alike` axes, the way it is about to be placed; else the selected piece's. */
  const alike = () =>
    tool && target ? (tool.alike ?? []).map((a) => vec(a).applyQuaternion(target!.quaternion)) : (turning?.alike ?? []);

  /** The truss and the lights: what "on the floor" is about. Objects stand wherever they are put. */
  const rig = () => pieces.filter((p) => !isObject(p.piece));

  /** The section a light hangs on. */
  const hangingOn = (light: Placed) => pieces.find((on) => clampedOn(light, on));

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
    view.render();
  };

  /** The open end under the pointer, if any. */
  const endAt = (at: { x: number; y: number }): End | undefined => {
    let near: End | undefined;
    let nearest = SNAP_PX;
    for (const open of openEnds(pieces)) {
      const s = toScreen(open.position);
      const d = Math.hypot(s.x - at.x, s.y - at.y);
      if (!s.behind && d < nearest) [near, nearest] = [open, d];
    }
    return near;
  };

  /** The placed piece under the pointer. */
  const pieceAt = (at: { x: number; y: number }) => models.pieceOn(view.rayAt(at));

  /** Where `piece` joins what is under the pointer: truss onto an open end, a light onto the side of a section, an object nowhere. */
  const joinAt = (piece: Piece, at: { x: number; y: number }) => {
    if (isObject(piece)) return null;
    if (isTruss(piece)) {
      const near = endAt(at);
      return near ? ontoEnd(piece, by, spins, near) : null;
    }
    const under = pieceAt(at);
    const on = pieces.find((p) => p.id === under);
    return on ? ontoTruss(view.rayAt(at), on, spins) : null;
  };

  const placement = (piece: Piece, at: { x: number; y: number }) => {
    // Onto what is under the pointer...
    const joined = joinAt(piece, at);
    if (joined) return joined;
    // ...otherwise standing on the floor.
    const hit = view.rayAt(at).intersectPlane(new THREE.Plane(Y, 0), new THREE.Vector3());
    if (!hit || hit.length() > 15000) return null;
    const { min } = models.boxOf(piece, turned);
    const position = new THREE.Vector3(Math.round(hit.x / GRID) * GRID, -min.y, Math.round(hit.z / GRID) * GRID);
    return { position, quaternion: turned.clone(), joint: null };
  };

  const updateGhost = () => {
    // Over a placed piece it can't join, a click selects it, so nothing is about to be placed.
    target = tool && pointer && (joinAt(tool, pointer) || pieceAt(pointer) === null) ? placement(tool, pointer) : null;
    if (ghost) {
      ghost.visible = target !== null;
      if (target) {
        ghost.position.copy(target.position);
        ghost.quaternion.copy(target.quaternion);
      }
    }
    render();
  };

  /** Redraws everything that depends on the pieces, the tool or the selection. */
  const refresh = () => {
    dragging.detach();
    models.clear();
    turning = null;
    const chosen = pieces.find((p) => p.id === selected);
    const assembly = chosen ? assemblyOf(chosen, pieces) : new Set<Placed>();
    const moving = chosen ? movedWith(chosen, pieces) : new Set<Placed>();
    // The first truss piece is never loose, and neither is a light.
    const first = pieces.find((p) => isTruss(p.piece));
    pieces.forEach((p) => {
      const group = models.add(p);
      if (p === chosen) models.paint(group, "selected");
      else if (moving.has(p)) models.paint(group, "joined");
      else if (p !== first && isTruss(p.piece) && assemblyOf(p, pieces).size === 1) models.paint(group, "loose");
      // The box, the arrows and the centre point sit on the piece that was clicked.
      if (p === chosen) {
        models.select(group);
        dragging.attach(group);
        // A piece turning on its own skips the turns that leave it looking the same; with others along, none do.
        let own = moving.size === 1 ? (p.piece.alike ?? []).map((a) => vec(a).applyQuaternion(squared(p.quaternion))) : [];
        // A clamped light swings every way, so no turn of it looks like another.
        if (hangingOn(p)) own = [];
        turning = { mesh: group, alike: own };
        if (p.piece.part.kind === "straight") models.showCentre(p.position);
      }
    });
    models.mark(tool && isTruss(tool) ? openEnds(pieces) : []);
    onChange({
      tool: tool?.id ?? null,
      selected: selected !== null,
      joined: assembly.size > 1,
      floating: rig().length > 0 && models.heightOf(rig()) >= 5,
      left: Object.fromEntries(PIECES.map((p) => [p.id, leftOf(p)])),
      design: toData(pieces),
      lights: toLights(pieces),
      objects: toObjects(pieces),
      blocked,
    });
    updateGhost();
  };

  const arm = (next: Piece | null) => {
    blocked = null;
    // None left of it: nothing to place.
    tool = next && leftOf(next) > 0 ? next : null;
    turned.identity();
    // A light on the floor stands on its brackets.
    if (tool && isLight(tool)) turned.copy(quarter(X, -1));
    spins = 0;
    by = 0;
    ghost?.removeFromParent();
    ghost = null;
    if (tool) {
      ghost = models.copy(tool);
      models.paint(ghost, "ghost");
      scene.add(ghost);
    }
  };

  /** Turns `moving` by `q` about `pivot`. */
  const rotate = (moving: Set<Placed>, pivot: THREE.Vector3, q: THREE.Quaternion) => {
    const before = models.heightOf(moving);
    const turnedPieces = [...moving].map((p) => ({
      ...p,
      position: p.position.clone().sub(pivot).applyQuaternion(q).add(pivot),
      quaternion: q.clone().multiply(p.quaternion).normalize(),
    }));
    // Standing on the floor before: standing on it after. Otherwise only kept out of it.
    const after = models.heightOf(turnedPieces);
    const lift = Math.abs(before) < 5 ? -after : Math.max(0, -after);
    for (const p of turnedPieces) p.position.y += lift;
    update(pieces.map((p) => turnedPieces.find((t) => t.id === p.id) ?? p));
  };

  /** Turns the selected piece and all that moves with it a quarter turn about the piece's middle. */
  const turnSelected = (way: Exclude<Turn, "spin">) => {
    const chosen = pieces.find((p) => p.id === selected);
    const axis = turnAxis(way, null);
    // Not mid-drag: the arrows are holding the piece.
    if (dragging.active() || !chosen || !axis || changesNothing(axis, turning?.alike ?? [])) return;
    // About the piece's own axes before its yaw (the nearer way round), so it stays at a yaw that can be saved.
    const yaw = yawBy(((yawOf(chosen.quaternion) + 45) % 90) - 45);
    rotate(movedWith(chosen, pieces), chosen.position, yaw.clone().multiply(hints.rotation(way)).multiply(yaw.invert()));
  };

  /** Swings a clamped light `step` degrees about the middle of its tube, the way the arrow for the key points. */
  const swing = (light: Placed, way: Exclude<Turn, "spin">, step: number) => {
    // About the light's own axes before its yaw, like the other turns.
    const yaw = yawBy(((yawOf(light.quaternion) + 45) % 90) - 45);
    const axis = turnAxis(way, null)?.clone().applyQuaternion(yaw);
    if (!axis) return;
    // The arrow's quarter turn tells which way round; the swing is the same axis by `step`.
    const quarterTurn = hints.rotation(way);
    const sense = Math.sign(new THREE.Vector3(quarterTurn.x, quarterTurn.y, quarterTurn.z).dot(turnAxis(way, null)!));
    const turnedBy = new THREE.Quaternion().setFromAxisAngle(axis, (sense * step * Math.PI) / 180);
    // Where it points now, turned about the world axis, as a swing of what it is clamped to.
    const now = posed(light).quaternion;
    const swung = { ...light, ...swingOf(light.quaternion.clone().invert().multiply(turnedBy).multiply(now)) };
    update(pieces.map((p) => (p === light ? swung : p)));
  };

  const turnChosen = (way: Exclude<Turn, "spin">, fine: boolean) => {
    const chosen = pieces.find((p) => p.id === selected);
    // Not mid-drag: the arrows are holding the piece.
    if (dragging.active() || !chosen) return;
    if (hangingOn(chosen)) swing(chosen, way, fine ? FINE_STEP : 90);
    else if (!fine) turnSelected(way);
    else if (way === "left" || way === "right") {
      rotate(movedWith(chosen, pieces), chosen.position, yawBy(way === "right" ? FINE_STEP : -FINE_STEP));
    }
  };

  const detachSelected = () => {
    const chosen = pieces.find((p) => p.id === selected);
    // Not mid-drag: the arrows are holding the piece.
    if (dragging.active() || !chosen || assemblyOf(chosen, pieces).size === 1) return;
    const moved = detached(chosen, pieces);
    const offset = moved.position.clone().sub(chosen.position);
    // Its lights go with it.
    update(pieces.map((p) => (p === chosen ? moved : clampedOn(p, chosen) ? { ...p, position: p.position.clone().add(offset) } : p)));
  };

  /** Whether the two would stand partly inside each other. */
  const overlapsMirror = (a: Placed, b: Placed) => {
    const box = (p: Placed) => models.boxOf(p.piece, p.quaternion).translate(p.position);
    return box(a).expandByScalar(-20).intersectsBox(box(b));
  };

  const mirrorEverything = () => {
    const images = pieces.filter((p) => !isItsOwnMirror(p) && !twinOf(p, pieces)).map((p) => ({ from: p, image: { ...mirrorOf(p), id: newId() } }));
    if (!images.length) return;
    const lacking = images.find(({ from }) => images.filter((i) => i.from.piece.id === from.piece.id).length > leftOf(from.piece));
    const crossing = images.find(({ from, image }) => overlapsMirror(from, image));
    const problem = lacking ? { why: "stock" as const, piece: lacking.from.piece.name } : crossing ? { why: "middle" as const, piece: crossing.from.piece.name } : null;
    blocked = problem;
    if (!problem) pieces = [...pieces, ...images.map((i) => i.image)];
    refresh();
  };

  const click = (at: { x: number; y: number }) => {
    const hit = pieceAt(at);
    // A click on a placed piece selects it; where an armed tool can join, the tool wins.
    if (hit !== null && !(tool && joinAt(tool, at))) {
      arm(null);
      selected = hit;
      refresh();
    } else if (tool) {
      pointer = at;
      updateGhost();
      if (!target) return;
      const { position, quaternion } = target;
      // A second click on the same spot would hide one piece inside another.
      if (pieces.some((p) => p.piece.id === tool!.id && p.position.distanceTo(position) < 5)) return;
      const placed: Placed = { id: newId(), piece: tool, position, quaternion, tilt: 0, pan: 0, roll: 0 };
      const added = [placed];
      const image = { ...mirrorOf(placed), id: newId() };
      // Its mirror image is a piece of its own, unless it looks the same mirrored or one already stands there.
      if (mirroring && !isItsOwnMirror(placed) && !pieces.some((p) => samePose(p, image))) {
        const why = leftOf(tool) < 2 ? "stock" : overlapsMirror(placed, image) ? "middle" : null;
        if (why) {
          blocked = { why, piece: tool.name };
          refresh();
          return;
        }
        added.push(image);
      }
      blocked = null;
      pieces = [...pieces, ...added];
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
    press = e.isPrimary && e.button === 0 && !dragging.hovering() ? { id: e.pointerId, ...local(e) } : null;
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
    view.resize(w, h);
    render();
  });
  resize.observe(host);
  controls.update();
  refresh();

  return {
    previews: drawPreviews(),
    complete: truss.complete,
    lightsComplete: lit.complete,
    objectsComplete: standing.complete,
    turn(way, fine) {
      if (!tool) {
        if (way !== "spin") turnChosen(way, Boolean(fine));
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
      const chosen = pieces.find((p) => p.id === selected);
      // Its mirror image goes with it.
      const twin = mirroring && chosen ? twinOf(chosen, pieces) : undefined;
      blocked = null;
      pieces = pieces.filter((p) => p.id !== selected && p.id !== twin?.id);
      selected = null;
      refresh();
    },
    detach: detachSelected,
    ground() {
      // Not mid-drag: the arrows are holding the piece.
      if (dragging.active() || !rig().length) return;
      const drop = new THREE.Vector3(0, models.heightOf(rig()), 0);
      update(pieces.map((p) => (isObject(p.piece) ? p : { ...p, position: p.position.clone().sub(drop) })));
    },
    mirrorAll: mirrorEverything,
    setMirror(on) {
      mirroring = on;
      blocked = null;
      refresh();
    },
    showEmitters(on) {
      models.showEmitters(on);
      render();
    },
    setLevels(levels) {
      models.setLevels(levels);
      render();
    },
    setTool(id) {
      arm(PIECES.find((p) => p.id === id) ?? null);
      selected = null;
      refresh();
    },
    dispose() {
      resize.disconnect();
      controls.dispose();
      dragging.dispose();
      hints.dispose();
      models.dispose();
      view.dispose();
    },
  };
}
