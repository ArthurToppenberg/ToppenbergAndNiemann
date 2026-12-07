"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PlugZap } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { copy } from "../lib/copy.ts";
import { dmxHelper, helperCommand, HELPER_COMMAND, HELPER_SCRIPT } from "../lib/dmx.ts";

const t = copy.hardware;

/** The button for the DMX output: lit while the helper sends, with a dot when there is a newer helper.
 * Without the helper, it opens how to get it; with an older one, how to update it. */
export function HardwareButton() {
  const [open, setOpen] = useState(false);
  const status = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.get, () => "missing" as const);
  const update = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.getUpdate, () => null);
  useEffect(() => dmxHelper.start(), []);
  return (
    <>
      <Button size="sm" variant="ghost" className="relative" title={t.title} aria-label={t.title} onClick={() => setOpen(true)}>
        <PlugZap className={status === "ready" ? "text-signal" : undefined} aria-hidden />
        {update && <span aria-hidden className="absolute top-1 right-1 size-2 rounded-full bg-amber-400" />}
      </Button>
      {open && status === "missing" && <HardwareDialog onClose={() => setOpen(false)} />}
      {open && status !== "missing" && update && <HardwareDialog update={update} onClose={() => setOpen(false)} />}
    </>
  );
}

/** How to get the DMX helper, while the page can't find it, or how to update it to the tag `update`. */
function HardwareDialog({ update, onClose }: { update?: string; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground">{update ? t.update : t.missing}</p>
        <code className="block rounded-lg bg-muted p-3 text-sm break-all select-all">{update ? helperCommand(update) : HELPER_COMMAND}</code>
        {!update && (
          <a href={HELPER_SCRIPT} target="_blank" rel="noreferrer" className="underline">
            {t.download}
          </a>
        )}
      </DialogContent>
    </Dialog>
  );
}
