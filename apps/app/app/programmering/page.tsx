import type { Metadata } from "next";
import { copy } from "../../lib/copy.ts";
import { WorkInProgress } from "../WorkInProgress";

export const metadata: Metadata = { title: copy.sections.programming };

export default function ProgrammingPage() {
  return <WorkInProgress section="/programmering" />;
}
