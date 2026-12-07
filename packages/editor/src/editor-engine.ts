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
//
// This file holds what is on screen and what the pointer and keys do. How pieces fit together is in
// joining.ts, the drag arrows in dragging.ts, the scene in drawing.ts and the code in design-code.ts.

import * as THREE from "three";
import { TRUSS_PIECES, type TrussPiece } from "@app/truss";
import { Y, encodeDesign, restoreDesign, stockLeft, type Placed } from "./design-code";
import { createDragging } from "./dragging";
import { createModels, createView, drawPreviews } from "./drawing";
import { assemblyOf, detached, ontoEnd, openEnds, otherEnds, vec, type End } from "./joining";
import { changesNothing, createTurnHints, turnAxis, type Joint, type Turn, type TurnKeys } from "./turn-hints";

/** Free placement on the floor snaps to this grid, in mm. */
const GRID = 100;
/** How close to an open end the pointer has to be to snap onto it, in screen pixels. */
const SNAP_PX = 30;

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
  const view = createView(host);
  const { canvas, scene, camera, controls, toScreen } = view;

  // Made before this file's own pointer listeners, so `dragging.hovering()` already says whether a press
  // landed on an arrow.
  const dragging = createDragging(view, {
    start() {
      const chosen = pieces.find((p) => p.uid === selected);
      if (!chosen) return null;
      const moving = assemblyOf(chosen, pieces);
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
      pieces = pieces.map((p) => (moving.has(p) ? { ...p, position: p.position.clone().add(offset) } : p));
      refresh();
    },
    changed: () => render(),
  });

  const models = createModels(scene);

  const restored = restoreDesign(design, stock);
  const { complete } = restored;
  let pieces = restored.pieces;
  /** How many more of a piece there are to build with. */
  const leftOf = (piece: TrussPiece) => stockLeft(stock, pieces, piece);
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

  const placement = (piece: TrussPiece, at: { x: number; y: number }) => {
    // Onto the open end under the pointer...
    const near = endAt(at);
    if (near) return ontoEnd(piece, by, spins, near);
    // ...otherwise standing on the floor.
    const hit = view.rayAt(at).intersectPlane(new THREE.Plane(Y, 0), new THREE.Vector3());
    if (!hit || hit.length() > 15000) return null;
    const { min } = models.boxOf(piece, turned);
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

  /** Redraws everything that depends on the pieces, the tool or the selection. */
  const refresh = () => {
    dragging.detach();
    models.clear();
    turning = null;
    const chosen = pieces.find((p) => p.uid === selected);
    const assembly = chosen ? assemblyOf(chosen, pieces) : new Set<Placed>();
    pieces.forEach((p, i) => {
      const group = models.add(p);
      if (p === chosen) models.paint(group, "selected");
      else if (assembly.has(p)) models.paint(group, "joined");
      else if (i > 0 && assemblyOf(p, pieces).size === 1) models.paint(group, "loose");
      // The box, the arrows and the centre point sit on the piece that was clicked.
      if (p === chosen) {
        models.select(group);
        dragging.attach(group);
        // A piece turning on its own skips the turns that leave it looking the same; with others joined, none do.
        const own = assembly.size === 1 ? (p.piece.alike ?? []).map((a) => vec(a).applyQuaternion(p.quaternion)) : [];
        turning = { mesh: group, alike: own };
        if (p.piece.part.kind === "straight") models.showCentre(p.position);
      }
    });
    models.mark(tool ? openEnds(pieces) : []);
    onChange({
      tool: tool?.id ?? null,
      selected: selected !== null,
      joined: assembly.size > 1,
      floating: pieces.length > 0 && models.heightOf(pieces) >= 5,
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
      ghost = models.copy(tool);
      models.paint(ghost, "ghost");
      scene.add(ghost);
    }
  };

  /** Turns the selected piece and all joined to it a quarter turn about the piece's middle. */
  const turnSelected = (way: Exclude<Turn, "spin">) => {
    const chosen = pieces.find((p) => p.uid === selected);
    const axis = turnAxis(way, null);
    // Not mid-drag: the arrows are holding the piece.
    if (dragging.active() || !chosen || !axis || changesNothing(axis, turning?.alike ?? [])) return;
    const moving = assemblyOf(chosen, pieces);
    const before = models.heightOf(moving);
    const q = hints.rotation(way);
    const pivot = chosen.position;
    const turnedPieces = [...moving].map((p) => ({
      ...p,
      position: p.position.clone().sub(pivot).applyQuaternion(q).add(pivot),
      quaternion: q.clone().multiply(p.quaternion).normalize(),
    }));
    // Standing on the floor before: standing on it after. Otherwise only kept out of it.
    const after = models.heightOf(turnedPieces);
    const lift = Math.abs(before) < 5 ? -after : Math.max(0, -after);
    for (const p of turnedPieces) p.position.y += lift;
    pieces = pieces.map((p) => turnedPieces.find((t) => t.uid === p.uid) ?? p);
    refresh();
  };

  const detachSelected = () => {
    const chosen = pieces.find((p) => p.uid === selected);
    // Not mid-drag: the arrows are holding the piece.
    if (dragging.active() || !chosen || assemblyOf(chosen, pieces).size === 1) return;
    const moved = detached(chosen, pieces);
    pieces = pieces.map((p) => (p === chosen ? moved : p));
    refresh();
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
      if (dragging.active() || !pieces.length) return;
      const drop = new THREE.Vector3(0, models.heightOf(pieces), 0);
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
      dragging.dispose();
      hints.dispose();
      models.dispose();
      view.dispose();
    },
  };
}
