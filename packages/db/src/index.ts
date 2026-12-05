// Everything that touches the database. Server only: apps import it from server code (types anywhere).
export { closeDb, db } from "./client.ts";
export { deleteUniverse, getUniverse, insertUniverse, listUniverses, renameUniverse, saveTruss, type UniverseData, type UniverseSummary } from "./universes.ts";
