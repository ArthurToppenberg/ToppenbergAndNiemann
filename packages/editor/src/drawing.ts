// What the truss editor draws: the room with its camera and DJ booth, the pieces and how they are
// painted, and the pictures in the toolbox. The scene is in mm, y up.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TABLE_WIDTH, djTable } from "@app/objects";
import { table } from "@app/objects/3d";
import { person } from "@app/objects/person";
import { FIXTURES, emitterColor } from "@app/fixtures";
import { LIGHT_MODELS } from "@app/fixtures/3d";
import { Parts, createRenderer, disposeMeshes, studioLights } from "@app/render/3d";
import { TRUSS_KINDS } from "@app/truss";
import { buildRig as build, trussModel, type Model3D } from "@app/truss/3d";
import { PIECES, posed, type Piece, type Placed } from "./design";
import type { End } from "./joining";

const BOOTH_PERSON = 560;

/** How each part looks, by its kind: the truss, the fixtures and the DJ table. */
const MODELS: Record<string, Model3D<never>> = { ...Object.fromEntries(TRUSS_KINDS.map((kind) => [kind, trussModel])), ...LIGHT_MODELS, table };

const buildRig = (parts: Parameters<typeof build>[0]) => build(parts, MODELS);

/** How deep an emitter's box is, in mm: the LEDs it holds stand inside it. */
const EMITTER_DEPTH = 16;

const SIGNAL = "#f5c242";
const LOOSE = "#e5383b";

/** The canvas in `host`, the floor with the DJ booth, and the camera that can be turned around them. */
export function createView(host: HTMLElement) {
  const renderer = createRenderer();
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const lights = studioLights();
  const grid = new THREE.GridHelper(20000, 40, "#5a4f33", "#2c2718");
  scene.add(...lights, grid);

  // The DJ booth is always there, in the middle of the grid. Its model stands behind a rig's front,
  // so move it forward until its middle is on the origin. Not part of the pieces: it can't be selected.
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

  const raycaster = new THREE.Raycaster();

  return {
    canvas,
    renderer,
    scene,
    camera,
    controls,
    /** The studio lights and the floor grid, for a view that wants them another way. */
    lights,
    grid,
    render: () => renderer.render(scene, camera),
    resize(w: number, h: number) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    /** Where a point of the scene is on the canvas, in px. */
    toScreen(v: THREE.Vector3) {
      const p = v.clone().project(camera);
      return { x: ((p.x + 1) / 2) * canvas.clientWidth, y: ((1 - p.y) / 2) * canvas.clientHeight, behind: p.z > 1 };
    },
    /** The line of sight through a point of the canvas. */
    rayAt({ x, y }: { x: number; y: number }): THREE.Ray {
      raycaster.setFromCamera(new THREE.Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2), camera);
      return raycaster.ray;
    },
    dispose() {
      disposeMeshes(booth);
      renderer.dispose();
      canvas.remove();
    },
  };
}

/** The pieces in the scene, the marks on them and their open ends. `outlines` draws the white edges round the emitters' boxes, while they are shown. */
export function createModels(scene: THREE.Scene, { outlines = true }: { outlines?: boolean } = {}) {
  // The middle of a selected straight section, shown through the truss.
  const centre = new THREE.Mesh(
    new THREE.SphereGeometry(55, 16, 12),
    new THREE.MeshBasicMaterial({ color: "#ff2d6f", depthTest: false, transparent: true }),
  );
  centre.renderOrder = 1;

  // Each piece's meshes are built once; copies in the scene share their geometry and materials.
  const templates = new Map<string, { group: THREE.Group; box: THREE.Box3 }>();
  for (const piece of PIECES) {
    const group = buildRig([piece.part]);
    templates.set(piece.id, { group, box: new THREE.Box3().setFromObject(group) });
  }
  const copy = (piece: Piece) => templates.get(piece.id)!.group.clone();

  const rig = new THREE.Group();
  const markers = new THREE.Group();
  scene.add(rig, markers);

  // The emitters of every placed light, as boxes. Only in the scene while shown. A box glows the colour its
  // channels are at: unlit, so it simply is that colour. A light with no levels (not patched) stays grey.
  const UNPATCHED = new THREE.Color("#aeb4be");
  /** One material for each emitter of each placed light, kept across rebuilds of the rig. */
  const emitterMaterials = new Map<string, { material: THREE.MeshBasicMaterial; placed: string; fixture: (typeof FIXTURES)[number]; index: number }>();
  let levels: Record<string, number[]> = {};
  const paintEmitter = (material: THREE.MeshBasicMaterial, fixture: (typeof FIXTURES)[number], placed: string, index: number) => {
    const given = levels[placed];
    if (!given) return material.color.copy(UNPATCHED);
    const [r, g, b] = emitterColor(fixture.profile, fixture.profile.emitters[index], given);
    material.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  };
  const emitterMaterial = (placed: string, fixture: (typeof FIXTURES)[number], index: number) => {
    const key = `${placed}:${index}`;
    let made = emitterMaterials.get(key);
    if (!made) {
      made = { material: new THREE.MeshBasicMaterial(), placed, fixture, index };
      emitterMaterials.set(key, made);
      paintEmitter(made.material, fixture, placed, index);
    }
    return made.material;
  };
  const emitterEdges = new THREE.LineBasicMaterial({ color: "#ffffff" });
  const emitterBoxes = FIXTURES.map((fixture) => ({
    id: fixture.id,
    fixture,
    geometries: fixture.profile.emitters.map(({ position, size: [w, h] }) => new THREE.BoxGeometry(w, h, EMITTER_DEPTH).translate(...position)),
    edges: fixture.profile.emitters.map(({ position, size: [w, h] }) => new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, EMITTER_DEPTH)).translate(...position)),
  }));
  let emittersShown = false;
  /** Puts a box on each emitter of a light. They are in the frame its model is built in, which is the group's own. */
  const addEmitters = (group: THREE.Group) => {
    const boxes = emitterBoxes.find((e) => e.id === group.userData.piece);
    const made = [
      ...(boxes?.geometries ?? []).map((g, i) => new THREE.Mesh(g, emitterMaterial(group.userData.id, boxes!.fixture, i))),
      ...(outlines ? (boxes?.edges ?? []) : []).map((g) => new THREE.LineSegments(g, emitterEdges)),
    ];
    for (const part of made) {
      part.userData.emitter = true;
      group.add(part);
    }
  };

  const markerGeometry = new THREE.SphereGeometry(70, 16, 12);
  const markerMaterial = new THREE.MeshBasicMaterial({ color: SIGNAL, depthTest: false, transparent: true, opacity: 0.85 });
  // The selected piece turns bright yellow, in a white box that shows through whatever is in front. What is
  // joined to it (and moves with it) turns a duller yellow.
  const looks = {
    ghost: new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.4, depthWrite: false }),
    loose: new THREE.MeshStandardMaterial({ color: LOOSE, emissive: LOOSE, emissiveIntensity: 0.35 }),
    selected: new THREE.MeshStandardMaterial({ color: SIGNAL, emissive: SIGNAL, emissiveIntensity: 0.6 }),
    joined: new THREE.MeshStandardMaterial({ color: "#8a6d24", roughness: 0.6 }),
  };
  const outline = new THREE.Box3Helper(new THREE.Box3(), "#ffffff");
  Object.assign(outline.material, { depthTest: false, transparent: true });
  /** Stands and turns as the piece in the box does, so the box turns with it. */
  const framed = new THREE.Group().add(outline);

  const paint = (group: THREE.Group, look: keyof typeof looks) =>
    group.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.userData.emitter) o.material = looks[look];
    });

  /** Fits the white box around a piece. */
  const frame = (mesh: THREE.Object3D) => {
    outline.box.copy(templates.get(mesh.userData.piece)!.box).expandByScalar(40);
    framed.position.copy(mesh.position);
    framed.quaternion.copy(mesh.quaternion);
  };

  /** The box around a piece standing the way `quaternion` turns it, at the origin. */
  const boxOf = (piece: Piece, quaternion: THREE.Quaternion) =>
    templates.get(piece.id)!.box.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(quaternion));

  return {
    copy,
    paint,
    boxOf,
    /** The lowest point of several pieces, in mm above the floor. */
    heightOf: (among: Iterable<Placed>) =>
      Math.min(
        ...Array.from(among, (p) => {
          const { position, quaternion } = posed(p);
          return position.y + boxOf(p.piece, quaternion).min.y;
        }),
      ),
    /** Sets what the emitters glow: the levels of each placed light's channels, by the light's id. */
    setLevels(next: Record<string, number[]>) {
      levels = next;
      for (const { material, placed, fixture, index } of emitterMaterials.values()) paintEmitter(material, fixture, placed, index);
    },
    /** Shows or hides the boxes of the lights' emitters. */
    showEmitters(on: boolean) {
      emittersShown = on;
      for (const group of rig.children) {
        group.children.filter((o) => o.userData.emitter).forEach((o) => o.removeFromParent());
        if (on) addEmitters(group as THREE.Group);
      }
    },
    /** Takes all pieces and their marks out of the scene. */
    clear() {
      rig.clear();
      framed.removeFromParent();
      centre.removeFromParent();
    },
    add(p: Placed): THREE.Group {
      const group = copy(p.piece);
      const { position, quaternion } = posed(p);
      group.position.copy(position);
      group.quaternion.copy(quaternion);
      group.userData = { id: p.id, piece: p.piece.id };
      if (emittersShown) addEmitters(group);
      rig.add(group);
      return group;
    },
    /** Puts the white box around a piece. */
    select(mesh: THREE.Object3D) {
      frame(mesh);
      scene.add(framed);
    },
    showCentre(at: THREE.Vector3) {
      centre.position.copy(at);
      scene.add(centre);
    },
    /** Keeps the box and the centre point on a piece being dragged. */
    follow(mesh: THREE.Object3D) {
      frame(mesh);
      centre.position.copy(mesh.position);
    },
    /** A dot on each of `ends`, and nowhere else. */
    mark(ends: End[]) {
      markers.clear();
      for (const end of ends) {
        const marker = new THREE.Mesh(markerGeometry, markerMaterial);
        marker.position.copy(end.position);
        markers.add(marker);
      }
    },
    meshesOf(among: Set<Placed>) {
      const ids = new Set([...among].map((p) => p.id));
      return rig.children.filter((mesh) => ids.has(mesh.userData.id));
    },
    /** The placed piece the ray hits first. Tested against each piece's box: the truss itself is mostly gaps. */
    pieceOn(ray: THREE.Ray): string | null {
      let found: string | null = null;
      let nearest = Infinity;
      for (const group of rig.children) {
        group.updateMatrixWorld();
        const local = ray.clone().applyMatrix4(group.matrixWorld.clone().invert());
        const hit = local.intersectBox(templates.get(group.userData.piece)!.box, new THREE.Vector3());
        const d = hit ? hit.distanceTo(local.origin) : Infinity;
        if (d < nearest) [found, nearest] = [group.userData.id, d];
      }
      return found;
    },
    dispose() {
      disposeMeshes(centre);
      for (const { group } of templates.values()) disposeMeshes(group);
      markerGeometry.dispose();
      emitterMaterials.forEach((m) => m.material.dispose());
      emitterEdges.dispose();
      for (const { geometries, edges } of emitterBoxes) [...geometries, ...edges].forEach((g) => g.dispose());
      markerMaterial.dispose();
      for (const material of Object.values(looks)) material.dispose();
      outline.dispose();
    },
  };
}

const PREVIEW = { w: 192, h: 128 };
/** The smallest width a preview covers, in mm, so the short pieces keep their sizes relative to each other. */
const PREVIEW_SPAN = 900;

/** Draws each piece on its own, seen isometrically, on a transparent background. */
export function drawPreviews(): Record<string, string> {
  const renderer = createRenderer({ alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(PREVIEW.w, PREVIEW.h, false);
  const scene = new THREE.Scene();
  scene.add(...studioLights());
  const aspect = PREVIEW.w / PREVIEW.h;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000);
  const previews: Record<string, string> = {};
  for (const piece of PIECES) {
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
