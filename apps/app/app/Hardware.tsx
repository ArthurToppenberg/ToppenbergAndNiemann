"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PlugZap } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { copy } from "../lib/copy.ts";
import { dmxHelper, HELPER_COMMAND, HELPER_SCRIPT } from "../lib/dmx.ts";

const t = copy.hardware;

/** The button for the DMX output, and the pop-up it opens. */
export function HardwareButton() {
  const [open, setOpen] = useState(false);
  const status = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.get, () => "missing" as const);
  useEffect(() => dmxHelper.start(), []);
  return (
    <>
      <Button size="sm" variant="ghost" title={t.title} aria-label={status === "ready" ? undefined : t.title} onClick={() => setOpen(true)}>
        <PlugZap aria-hidden />
        {status === "ready" && <span className="max-sm:sr-only">{t.ready}</span>}
      </Button>
      {open && <HardwareDialog onClose={() => setOpen(false)} />}
    </>
  );
}

/** Whether the DMX helper is running, and if it isn't, how to get it. Mounted only while open. */
function HardwareDialog({ onClose }: { onClose: () => void }) {
  const status = useSyncExternalStore(dmxHelper.subscribe, dmxHelper.get, () => "missing" as const);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{status === "missing" ? t.missingTitle : t.title}</DialogTitle>
        </DialogHeader>
        {status === "missing" && (
          <>
            <p className="text-muted-foreground">{t.missing}</p>
            <code className="block rounded-lg bg-muted p-3 text-sm break-all select-all">{HELPER_COMMAND}</code>
            <a href={HELPER_SCRIPT} target="_blank" rel="noreferrer" className="underline">
              {t.download}
            </a>
          </>
        )}
        {status === "nodongle" && (
          <p role="alert" className="text-signal">
            {t.nodongle}
          </p>
        )}
        {status === "ready" && <p className="text-muted-foreground">{t.connected}</p>}
      </DialogContent>
    </Dialog>
  );
}
