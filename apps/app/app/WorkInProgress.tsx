import { copy } from "../lib/copy.ts";

/** A section of a universe that isn't built yet. */
export function WorkInProgress() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <p className="font-bold text-muted-foreground">{copy.sections.wip}</p>
    </div>
  );
}
