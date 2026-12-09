"use client";

import { useSyncExternalStore } from "react";
import { copy } from "../lib/copy.ts";
import { tabStatus } from "../lib/single-tab.ts";

/** Shows the app in the first tab only. In any other tab the app never starts, so it can't save over the first. */
export function SingleTab({ children }: { children: React.ReactNode }) {
  const status = useSyncExternalStore(tabStatus.subscribe, tabStatus.get, () => "checking" as const);
  if (status === "open") return children;
  if (status === "blocked") {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <p className="font-bold text-muted-foreground">{copy.singleTab}</p>
      </main>
    );
  }
  return null;
}
