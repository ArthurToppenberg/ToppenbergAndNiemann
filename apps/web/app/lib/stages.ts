// The stages we build, each designed in a JSON file in ./stages (format: packages/stage/stage.schema.json).
// loadStage checks the file and fails the build on a mistake. To add a stage, add a JSON file and load it here.
import { loadStage } from "@app/stage";
import largeTripodDesign from "./stages/large-tripod.json";
import uStageDesign from "./stages/u-stage.json";
import uStageRotatedDesign from "./stages/u-stage-rotated.json";

export const uStage = loadStage(uStageDesign);
export const uStageRotated = loadStage(uStageRotatedDesign);
export const largeTripod = loadStage(largeTripodDesign);
