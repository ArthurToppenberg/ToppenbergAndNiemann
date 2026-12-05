"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { UniverseSummary } from "@app/db";
import { Button } from "@app/ui/components/button";
import { Logo } from "@app/ui/components/logo";
import { forgetLocal } from "../lib/autosave.ts";
import { copy } from "../lib/copy.ts";
import { sectionPath } from "../lib/sections.ts";
import type { User } from "../lib/session.ts";
import { createUniverse, removeUniverse, renameUniverse, type UniverseResult } from "./actions";
import { ConfirmDialog, NameDialog } from "./dialogs";
import { TopBar } from "./TopBar";

const t = copy.universes;

/** The dialog that is open. */
type Asking = { about: "create" } | { about: "rename" | "remove"; universe: UniverseSummary };

/** The team's universes: the front page. */
export function Universes({ user, found }: { user: User; found: UniverseSummary[] }) {
  const [universes, setUniverses] = useState(found);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [problem, setProblem] = useState<keyof typeof t.errors | null>(null);
  const [busy, startTransition] = useTransition();

  const ask = (next: Asking | null) => {
    setProblem(null);
    setAsking(next);
  };

  const run = (action: () => Promise<UniverseResult>, done: (id: number | null) => void) => {
    setProblem(null);
    startTransition(async () => {
      const result = await action().catch((): UniverseResult => ({ ok: false, error: "failed" }));
      if (!result.ok) {
        setProblem(result.error);
        return;
      }
      setUniverses(result.universes);
      done(result.id);
    });
  };

  const create = (name: string) =>
    run(
      () => createUniverse(name),
      (id) => id && window.location.assign(sectionPath(id)),
    );

  const rename = (universe: UniverseSummary, name: string) =>
    run(
      () => renameUniverse(universe.id, name),
      () => setAsking(null),
    );

  const remove = (universe: UniverseSummary) =>
    run(
      () => removeUniverse(universe.id),
      () => forgetLocal(universe.id),
    );

  const close = () => ask(null);
  const error = problem && (
    <p role="alert" className="text-signal">
      {t.errors[problem]}
    </p>
  );

  return (
    <main className="flex h-svh flex-col">
      <TopBar user={user}>
        <div className="flex-1">
          <Logo />
        </div>
      </TopBar>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-bold">{t.heading}</h1>
            <Button size="sm" disabled={busy} onClick={() => ask({ about: "create" })}>
              <Plus aria-hidden />
              {t.create}
            </Button>
          </div>
          {/* A name dialog shows what went wrong itself. */}
          {asking?.about !== "create" && asking?.about !== "rename" && error}

          <ul className="flex flex-col gap-1">
            {universes.map((u) => (
              <li key={u.id} className="flex items-center gap-1 bg-muted p-2">
                <a href={sectionPath(u.id)} className="min-w-0 flex-1 hover:text-signal">
                  <span className="block truncate font-bold">{u.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {new Date(u.updatedAt).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen" })}
                    {u.updatedBy && ` ${t.by} ${u.updatedBy}`}
                  </span>
                </a>
                <Button size="icon-sm" variant="ghost" title={t.rename} aria-label={`${t.rename}: ${u.name}`} onClick={() => ask({ about: "rename", universe: u })}>
                  <Pencil aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" title={t.remove} aria-label={`${t.remove}: ${u.name}`} disabled={busy} onClick={() => ask({ about: "remove", universe: u })}>
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          {universes.length === 0 && <p className="text-muted-foreground">{t.empty}</p>}
        </div>
      </div>

      {asking?.about === "create" && <NameDialog title={t.create} submit={t.submitCreate} busy={busy} error={error} onSubmit={create} onClose={close} />}
      {asking?.about === "rename" && <NameDialog title={t.rename} submit={t.save} initial={asking.universe.name} busy={busy} error={error} onSubmit={(name) => rename(asking.universe, name)} onClose={close} />}
      {asking?.about === "remove" && <ConfirmDialog title={t.remove} question={t.confirmRemove(asking.universe.name)} confirm={t.remove} onConfirm={() => remove(asking.universe)} onClose={close} />}
    </main>
  );
}
