import { Logo } from "@app/ui/components/logo";
import { copy } from "../lib/copy.ts";
import { requireUser } from "../lib/session.ts";
import { Sections, type SectionHref } from "./Sections";

/** A part of tn app that isn't built yet, for logged-in users only. */
export async function WorkInProgress({ section }: { section: SectionHref }) {
  await requireUser();
  return (
    <main className="flex h-svh flex-col">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-card px-2">
        <Logo />
      </header>
      <div className="flex flex-1 items-center justify-center p-6">
        <h1 className="font-bold text-muted-foreground">{copy.sections.wip}</h1>
      </div>
      <Sections current={section} />
    </main>
  );
}
