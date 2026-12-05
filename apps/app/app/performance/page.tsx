import type { Metadata } from "next";
import { copy } from "../../lib/copy.ts";
import { WorkInProgress } from "../WorkInProgress";

export const metadata: Metadata = { title: copy.sections.performance };

export default function PerformancePage() {
  return <WorkInProgress section="/performance" />;
}
