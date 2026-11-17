// Admin preview at /admin/preview: every catalog piece and every stage in 2D and 3D side by side, for
// checking a stage design or a new model. Not linked from the site, kept out of search engines.
import { loadStage } from "@app/stage";
import { StageDiagram } from "@app/stage-2d";
import { Stage3D } from "@app/stage-3d";
import { largeTripod, uStage, uStageRotated } from "../../lib/stages";
import catalogDesign from "./catalog.json";

export const metadata = { title: "Scene-preview", robots: { index: false, follow: false } };

const catalog = loadStage(catalogDesign);

export default function StagePreview() {
  return (
    <main className="flex flex-col gap-8 p-6 pt-24">
      {[catalog, uStage, uStageRotated, largeTripod].map((s) => (
        <section key={s.id} id={s.id} className="grid gap-4 lg:grid-cols-2">
          <div className="aspect-[16/9]">
            <StageDiagram model={s} id={`p2-${s.id}`} />
          </div>
          <div className="aspect-[16/9]" data-stage-3d={s.id}>
            <Stage3D parts={s.parts} width={s.width} height={s.height}>
              <StageDiagram model={s} id={`p3-${s.id}`} />
            </Stage3D>
          </div>
        </section>
      ))}
    </main>
  );
}
