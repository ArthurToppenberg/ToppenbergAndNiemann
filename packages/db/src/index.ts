// Everything that touches the database. Server only: apps import it from server code (types anywhere).
export { closeDb, db } from "./client.ts";
export { deleteDesign, insertDesign, listDesigns, updateDesign, type Design } from "./designs.ts";
