"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { UniverseData } from "@app/db";
import { preloadEditor } from "@app/editor";
import { Button } from "@app/ui/components/button";
import { Logo } from "@app/ui/components/logo";
import { createAutosave, type Autosave } from "../lib/autosave.ts";
import { copy } from "../lib/copy.ts";
import { storedPart } from "../lib/parts.ts";
import { isSectionSlug } from "../lib/sections.ts";
import type { User } from "../lib/session.ts";
import { HardwareButton } from "./Hardware";
import { SaveIndicator } from "./SaveIndicator";
import { Programming } from "./Programming";
import { Sections } from "./Sections";
import { TopBar } from "./TopBar";
import { WorkInProgress } from "./WorkInProgress";
import { Workspace } from "./Workspace";

/** For a value that never changes after hydration. */
const never = () => () => {};

/** An open universe: a bar on top, the section that is chosen, and the sections along the bottom. */
export function Universe({ user, universe }: { user: User; universe: UniverseData }) {
  /** The universe as it was opened. From then on the browser is ahead of the server. */
  const [opened] = useState(universe);
  // Only in the browser: autosave starts from what this browser may have kept, which the server can't see.
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  const autosave = useMemo(() => (inBrowser ? createAutosave(opened.id, "truss", storedPart("truss", opened.parts.truss)) : null), [inBrowser, opened]);

  useEffect(() => {
    if (!autosave) return;
    // Fetched now, whichever section is open: the network may be gone by the time it is needed.
    preloadEditor().catch(() => {});
    return autosave.start();
  }, [autosave]);

  return autosave && <Open user={user} name={universe.name} id={universe.id} autosave={autosave} />;
}

function Open({ user, id, name, autosave }: { user: User; id: number; name: string; autosave: Autosave }) {
  const { status, dirty, held } = useSyncExternalStore(autosave.subscribe, autosave.state, autosave.state);
  const last = usePathname().split("/")[3] ?? "";
  const section = isSectionSlug(last) ? last : "";

  return (
    <main className="flex h-svh flex-col overflow-hidden">
      <TopBar user={user} unsaved={dirty} onLeave={autosave.leave}>
        {/* A full page load: the browser then asks if something has not reached the database. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" title={copy.universes.heading} aria-label={copy.universes.heading} className="shrink-0">
          <ArrowLeft aria-hidden className="size-5 md:hidden" />
          <Logo className="max-md:hidden" />
        </a>
        <h1 className="min-w-0 flex-1 truncate font-bold md:pl-2">{name}</h1>
        <HardwareButton />
        <SaveIndicator status={status} />
      </TopBar>

      {held && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-3 py-2">
          <p className="text-signal">{copy.save.incomplete}</p>
          <Button size="sm" onClick={autosave.release}>
            {copy.save.anyway}
          </Button>
        </div>
      )}

      {section === "" ? <Workspace autosave={autosave} /> : section === "programmering" ? <Programming /> : <WorkInProgress />}

      <Sections universeId={id} current={section} />
    </main>
  );
}
