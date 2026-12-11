"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { UniverseData } from "@app/db";
import { preloadEditor } from "@app/editor";
import { Button } from "@app/ui/components/button";
import { Logo } from "@app/ui/components/logo";
import { combined, createAutosave, type Autosave } from "../lib/autosave.ts";
import { copy } from "../lib/copy.ts";
import { storedPart, type Part } from "../lib/parts.ts";
import { isSectionSlug } from "../lib/sections.ts";
import type { User } from "../lib/session.ts";
import { HardwareButton } from "./Hardware";
import { SaveIndicator } from "./SaveIndicator";
import { Configuration } from "./Configuration";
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
  const autosaves = useMemo(() => {
    if (!inBrowser) return null;
    const of = (part: Part) => createAutosave(opened.id, part, storedPart(part, opened.parts[part]));
    return { truss: of("truss"), lights: of("lights"), objects: of("objects"), patch: of("patch"), paths: of("paths"), effects: of("effects"), emitters: of("emitters") };
  }, [inBrowser, opened]);

  useEffect(() => {
    if (!autosaves) return;
    // Fetched now, whichever section is open: the network may be gone by the time it is needed.
    preloadEditor().catch(() => {});
    const stops = Object.values(autosaves).map((autosave) => autosave.start());
    return () => stops.forEach((stop) => stop());
  }, [autosaves]);

  return autosaves && <Open user={user} name={universe.name} id={universe.id} autosaves={autosaves} />;
}

function Open({ user, id, name, autosaves }: { user: User; id: number; name: string; autosaves: Record<Part, Autosave> }) {
  const { truss, lights, objects, patch, paths, effects, emitters } = autosaves;
  const trussState = useSyncExternalStore(truss.subscribe, truss.state, truss.state);
  const lightsState = useSyncExternalStore(lights.subscribe, lights.state, lights.state);
  const objectsState = useSyncExternalStore(objects.subscribe, objects.state, objects.state);
  const patchState = useSyncExternalStore(patch.subscribe, patch.state, patch.state);
  const pathsState = useSyncExternalStore(paths.subscribe, paths.state, paths.state);
  const effectsState = useSyncExternalStore(effects.subscribe, effects.state, effects.state);
  const emittersState = useSyncExternalStore(emitters.subscribe, emitters.state, emitters.state);
  const { status, dirty, held } = combined([trussState, lightsState, objectsState, patchState, pathsState, effectsState, emittersState]);
  const last = usePathname().split("/")[3] ?? "";
  const section = isSectionSlug(last) ? last : "";

  return (
    <main className="flex h-svh flex-col overflow-hidden">
      <TopBar user={user} unsaved={dirty} onLeave={() => Object.values(autosaves).forEach((autosave) => autosave.leave())}>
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
          <Button size="sm" onClick={() => Object.values(autosaves).forEach((autosave) => autosave.release())}>
            {copy.save.anyway}
          </Button>
        </div>
      )}

      {section === "" ? (
        <Workspace truss={truss} lights={lights} objects={objects} patch={patch} />
      ) : section === "konfiguration" ? (
        <Configuration truss={truss} lights={lights} objects={objects} patch={patch} />
      ) : section === "programmering" ? (
        <Programming truss={truss} lights={lights} objects={objects} patch={patch} paths={paths} effects={effects} emitters={emitters} />
      ) : (
        <WorkInProgress />
      )}

      <Sections universeId={id} current={section} />
    </main>
  );
}
