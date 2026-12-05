import { Cloud, CloudCheck, CloudOff, HardDrive, LoaderCircle, TriangleAlert } from "lucide-react";
import { cn } from "@app/ui/lib/utils";
import type { SaveStatus } from "../lib/autosave.ts";
import { copy } from "../lib/copy.ts";

const t = copy.save;

const SHOWN: Record<SaveStatus, { text: string; Icon: typeof Cloud; warn?: boolean }> = {
  saved: { text: t.saved, Icon: CloudCheck },
  offline: { text: t.offline, Icon: CloudOff, warn: true },
  local: { text: t.local, Icon: HardDrive },
  saving: { text: t.saving, Icon: LoaderCircle },
  unreachable: { text: t.unreachable, Icon: CloudOff, warn: true },
  unsaved: { text: t.unsaved, Icon: TriangleAlert, warn: true },
  login: { text: copy.universes.errors.login, Icon: TriangleAlert, warn: true },
  missing: { text: copy.universes.errors.missing, Icon: TriangleAlert, warn: true },
};

/** Where the work on screen is: in the database, on its way, or only in this browser. */
export function SaveIndicator({ status }: { status: SaveStatus }) {
  const { text, Icon, warn } = SHOWN[status];
  return (
    <p role="status" className={cn("flex max-w-[45vw] shrink-0 items-center gap-1.5 text-xs leading-tight", warn ? "text-signal" : "text-muted-foreground")}>
      <Icon aria-hidden className={cn("size-4 shrink-0", status === "saving" && "animate-spin")} />
      <span>
        {text}{" "}
        {status === "login" && (
          // A new tab: logging in there lets this one save, without losing what is on screen.
          <a href="/login" target="_blank" className="underline underline-offset-4">
            {copy.login.title}
          </a>
        )}
      </span>
    </p>
  );
}
