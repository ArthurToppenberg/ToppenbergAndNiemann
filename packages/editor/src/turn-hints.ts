// The three curved arrows around a piece being placed on the floor, showing how the keys turn it:
// J and L about the vertical (y) axis, I and K about the x axis, U and O about the z axis. A piece
// snapped onto an end gets one arrow around the joint instead: R. A key icon (an HTML element) sits
// at each arrowhead. A turn that would leave the piece looking the same (see `alike` in @app/truss)
// gets no arrow. Used by editor-engine.ts.

import * as THREE from "three";
import { disposeMeshes } from "@app/render/3d";

export type Turn = "left" | "right" | "up" | "down" | "rollLeft" | "rollRight" | "spin";
export type TurnKeys = Partial<Record<Turn, HTMLElement>>;
/** Where a snapped piece is joined, and the axis it can spin on there. */
export type Joint = { at: THREE.Vector3; axis: THREE.Vector3 };

/** How much of a circle the floor arrows cover, and the arrow around a joint. */
const SPAN = (Math.PI * 2) / 3;
const SPIN_SPAN = (Math.PI * 3) / 2;
/** Radius of the arrows as a share of the distance to the camera, so they keep their size on screen. */
const SIZE = 0.09;

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** The world axis each floor key turns about. */
const AXIS: Record<Exclude<Turn, "spin">, THREE.Vector3> = { left: Y, right: Y, up: X, down: X, rollLeft: Z, rollRight: Z };

/** The axis `turn` turns a piece about: its floor axis, or the joint's for a spin. */
export const turnAxis = (turn: Turn, joint: Joint | null): THREE.Vector3 | null => (turn === "spin" ? (joint?.axis ?? null) : AXIS[turn]);

/** Whether a quarter turn about `axis` leaves a piece with these `alike` axes (world frame) looking the same. */
export const changesNothing = (axis: THREE.Vector3, alike: THREE.Vector3[]) => alike.some((a) => Math.abs(a.dot(axis)) > 0.99);

/** An arc of radius 1 in the xy plane, centred on +x, with a head on each of `ends` (1 is the +y end). */
function arc(color: string, span = SPAN, ends = [-1, 1]): THREE.Group {
  const material = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const band = new THREE.TorusGeometry(1, 0.025, 8, 64, span);
  band.rotateZ(-span / 2);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(band, material));
  for (const end of ends) {
    const angle = (end * span) / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 16), material);
    head.position.set(Math.cos(angle), Math.sin(angle), 0);
    // A cone points along +y: turn it along the arc, away from its middle.
    head.rotation.z = angle + (end < 0 ? Math.PI : 0);
    group.add(head);
  }
  for (const mesh of group.children) mesh.renderOrder = 1;
  return group;
}

export function createTurnHints(camera: THREE.PerspectiveCamera, keys: TurnKeys) {
  const yaw = arc("#4ade80");
  const pitch = arc("#f87171");
  const roll = arc("#60a5fa");
  const spin = arc("#ffffff", SPIN_SPAN, [1]);
  const object = new THREE.Group();
  object.add(yaw, pitch, roll, spin);
  /** 1 when the camera is in front of the piece, -1 when behind: I/K and U/O swap with it. */
  let side = 1;

  /** Lays `group` out so its middle points `middle` and its upper end `end` points `along`. */
  const place = (group: THREE.Group, centre: THREE.Vector3, middle: THREE.Vector3, along: THREE.Vector3, width: number, height: number, ends: Turn[], span = SPAN) => {
    const radius = camera.position.distanceTo(centre) * SIZE;
    group.position.copy(centre);
    group.scale.setScalar(radius);
    group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(middle, along, middle.clone().cross(along)));
    ends.forEach((turn, i) => {
      const key = keys[turn];
      if (!key) return;
      // Just past the arrowhead.
      const angle = (i === 0 ? 1 : -1) * (span / 2 + 0.32);
      const at = middle.clone().multiplyScalar(Math.cos(angle)).addScaledVector(along, Math.sin(angle));
      const screen = at.multiplyScalar(radius).add(centre).project(camera);
      key.style.display = screen.z < 1 ? "flex" : "none";
      key.style.transform = `translate(${((screen.x + 1) / 2) * width}px, ${((1 - screen.y) / 2) * height}px) translate(-50%, -50%)`;
    });
  };

  return {
    object,
    /**
     * Puts the arrows around a `piece` free on the floor, or around the `joint` of a snapped one; null
     * for both hides them. `alike` are the piece's `alike` axes in the world frame: the arrows around them
     * are hidden. `width` and `height` are the view's, in px.
     */
    update(piece: THREE.Object3D | null, joint: Joint | null, alike: THREE.Vector3[], width: number, height: number) {
      const shown = (axis: THREE.Vector3) => !changesNothing(axis, alike);
      yaw.visible = piece !== null && shown(Y);
      pitch.visible = piece !== null && shown(X);
      roll.visible = piece !== null && shown(Z);
      spin.visible = joint !== null && shown(joint.axis);
      // `place` shows the keys of the arrows in use.
      for (const key of Object.values(keys)) key.style.display = "none";
      if (joint && spin.visible) {
        // Facing the camera as far as the axis allows; any way across it when seen straight down it.
        const middle = camera.position.clone().sub(joint.at).projectOnPlane(joint.axis);
        if (middle.lengthSq() < 1) middle.set(joint.axis.y, joint.axis.z, joint.axis.x);
        middle.normalize();
        place(spin, joint.at, middle, joint.axis.clone().cross(middle), width, height, ["spin"], SPIN_SPAN);
      }
      if (!piece) return;
      const box = new THREE.Box3().setFromObject(piece);
      const centre = box.getCenter(new THREE.Vector3());

      // About y: lying flat at the foot of the piece, on the side facing the camera.
      const foot = new THREE.Vector3(centre.x, box.min.y + 20, centre.z);
      const front = camera.position.clone().sub(foot).setY(0).normalize();
      if (yaw.visible) place(yaw, foot, front, Y.clone().cross(front), width, height, ["right", "left"]);

      // About x: standing at the piece's right end, again facing the camera, and clear of the other arrow.
      const clear = centre.x + camera.position.distanceTo(foot) * SIZE;
      const end = new THREE.Vector3(Math.max(box.max.x + 150, clear), centre.y, centre.z);
      const facing = camera.position.clone().sub(end).setX(0).normalize();
      side = camera.position.z >= centre.z ? 1 : -1;
      const upwards = new THREE.Vector3(0, facing.z * side, -facing.y * side);
      if (pitch.visible) place(pitch, end, facing, upwards, width, height, ["up", "down"]);

      // About z: arching over the top of the piece.
      const over = new THREE.Vector3(centre.x, box.max.y - camera.position.distanceTo(centre) * SIZE * 0.2, centre.z);
      if (roll.visible) place(roll, over, Y, new THREE.Vector3(side, 0, 0), width, height, ["rollRight", "rollLeft"]);
    },
    /** The quarter turn a floor key makes: the piece moves the way its arrowhead points. */
    rotation(turn: Exclude<Turn, "spin">): THREE.Quaternion {
      const quarters: Record<Exclude<Turn, "spin">, number> = {
        left: -1,
        right: 1,
        up: -side,
        down: side,
        rollLeft: side,
        rollRight: -side,
      };
      return new THREE.Quaternion().setFromAxisAngle(AXIS[turn], (quarters[turn] * Math.PI) / 2);
    },
    dispose() {
      disposeMeshes(object);
    },
  };
}
