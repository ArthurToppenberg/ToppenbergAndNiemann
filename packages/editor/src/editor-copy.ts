import type { EditorLabels } from "./editor";

/** The truss editor's Danish text, with the title and description of the page it is on. */
export const editorCopy: EditorLabels & { title: string; description: string } = {
  title: "Truss-editor",
  description: "Byg din egen truss-opstilling i 3D.",
  toolbox: "Komponenter",
  left: "tilbage",
  backspace: "Backspace",
  shift: "Hold Shift for at dreje 15°",
  detach: "Kobl fra",
  ground: "Sæt på gulvet",
  settings: "Indstillinger",
  emitters: "Vis emittere",
  mirror: "Spejl",
  mirrorAll: "Spejl alt der er placeret",
  mirrorStock: "kan ikke spejles: der er ikke nok af den tilbage",
  mirrorMiddle: "kan ikke spejles: den ville komme til at stå i sit eget spejlbillede",
  failed: "3D-visningen kunne ikke startes. Prøv en browser med WebGL.",
};
