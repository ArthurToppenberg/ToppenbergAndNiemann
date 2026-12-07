"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PlugZap } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { copy } from "../lib/copy.ts";
import { dmxHelper, HELPER_COMMAND, HELPER_SCRIPT } from "../lib/dmx.ts";

const t = copy.hardware;

/** The button for the DMX output: lit while the helper sends. Without the helper, it opens how to get it. */
export function HardwareButton() {
  const [open, setOpen] = useState(false);
  const status = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.get, () => "missing" as const);
  useEffect(() => dmxHelper.start(), []);
  return (
    <>
      <Button size="sm" variant="ghost" title={t.title} aria-label={t.title} onClick={() => setOpen(true)}>
        <PlugZap className={status === "ready" ? "text-signal" : undefined} aria-hidden />
      </Button>
      {open && status === "missing" && <HardwareDialog onClose={() => setOpen(false)} />}
    </>
  );
}

/** How to get the DMX helper. Shown while the page can't find it. */
function HardwareDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground">{t.missing}</p>
        <code className="block rounded-lg bg-muted p-3 text-sm break-all select-all">{HELPER_COMMAND}</code>
        <a href={HELPER_SCRIPT} target="_blank" rel="noreferrer" className="underline">
          {t.download}
        </a>
      </DialogContent>
    </Dialog>
  );
}
