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
  failed: "3D-visningen kunne ikke startes. Prøv en browser med WebGL.",
};
