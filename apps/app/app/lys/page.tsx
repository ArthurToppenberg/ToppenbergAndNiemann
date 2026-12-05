import type { Metadata } from "next";
import { copy } from "../../lib/copy.ts";
import { WorkInProgress } from "../WorkInProgress";

export const metadata: Metadata = { title: copy.sections.light };

export default function LightPage() {
  return <WorkInProgress section="/lys" />;
}
