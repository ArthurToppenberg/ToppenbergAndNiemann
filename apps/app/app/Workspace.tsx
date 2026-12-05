"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { DockviewApi } from "dockview-react";
import { Save } from "lucide-react";
import { TRUSS_STOCK } from "@app/stage";
import { StageEditorProvider } from "@app/stage-3d/editor";
import { editorCopy } from "@app/stage-3d/editor-copy";
import { Button } from "@app/ui/components/button";
import { Logo } from "@app/ui/components/logo";
import { cn } from "@app/ui/lib/utils";
import { authClient } from "../lib/auth-client.ts";
import { copy } from "../lib/copy.ts";
import type { Design } from "../lib/designs.ts";
import type { User } from "../lib/session.ts";
import { AccountMenu, PasswordDialog } from "./Account";
import { removeDesign, renameDesign, saveDesign, type DesignResult } from "./actions";
import { DesignListContext } from "./DesignsPanel";
import { ConfirmDialog, NameDialog } from "./dialogs";
import { Dock, LayoutMenu } from "./Dock";

const t = copy.designs;

/** The dialog that is open. */
type Asking =
  | { about: "saveAs" | "logout" | "password" }
  | { about: "overwrite" | "rename" | "remove"; design: Design };

type Problem = keyof typeof t.errors | "popup";

function ErrorText({ problem }: { problem: Problem }) {
  return (
    <p role="alert" className="text-signal">
      {problem === "popup" ? copy.layout.blocked : t.errors[problem]}{" "}
      {problem === "login" && (
        // A new tab: logging in there lets this one save, without losing what is on screen.
        <a href="/login" target="_blank" className="underline underline-offset-4">
          {copy.login.title}
        </a>
      )}
    </p>
  );
}

/** The truss editor with the team's saved designs: a bar on top, and the panels under it. */
export function Workspace({ user, saved, openId }: { user: User; saved: Design[]; openId: number | null }) {
  const opened = saved.find((d) => d.id === openId)?.code ?? "";
  const [designs, setDesigns] = useState(saved);
  const [currentId, setCurrentId] = useState(openId);
  const [code, setCode] = useState(opened);
  const [complete, setComplete] = useState(true);
  const [dock, setDock] = useState<DockviewApi | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [defaultPassword, setDefaultPassword] = useState(user.defaultPassword);
  const [busy, startTransition] = useTransition();

  const current = designs.find((d) => d.id === currentId) ?? null;
  /** There is something on screen that is not in the database. */
  const unsaved = current ? current.code !== code : code !== "";
  const leaving = useRef(false);

  // The design only lives on this page until it is saved, so the browser asks before throwing it away:
  // on reload, on closing the tab, and on opening another design.
  useEffect(() => {
    if (!unsaved) return;
    const ask = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [unsaved]);

  const ask = (next: Asking | null) => {
    setProblem(null);
    setAsking(next);
  };

  /** Keeps `?id=` in step with the design that is open, so a reload opens it again. */
  const remember = (id: number | null) => {
    setCurrentId(id);
    const url = new URL(window.location.href);
    if (id === null) url.searchParams.delete("id");
    else url.searchParams.set("id", String(id));
    window.history.replaceState(null, "", url);
  };

  const run = (action: () => Promise<DesignResult>, done: (id: number | null) => void) => {
    setProblem(null);
    startTransition(async () => {
      const result = await action().catch((): DesignResult => ({ ok: false, error: "failed" }));
      if (!result.ok) {
        setProblem(result.error);
        return;
      }
      setDesigns(result.designs);
      done(result.id);
    });
  };

  const overwrite = (design: Design) =>
    run(
      () => saveDesign(design.id, design.name, code),
      () => setComplete(true),
    );

  const save = () => {
    if (!current) ask({ about: "saveAs" });
    else if (!complete) ask({ about: "overwrite", design: current });
    else overwrite(current);
  };

  const saveAsNew = (name: string) =>
    run(
      () => saveDesign(null, name, code),
      (id) => {
        remember(id);
        setComplete(true);
        setAsking(null);
      },
    );

  const rename = (design: Design, name: string) =>
    run(
      () => renameDesign(design.id, name),
      () => setAsking(null),
    );

  const remove = (design: Design) =>
    run(
      () => removeDesign(design.id),
      () => {
        if (design.id === currentId) remember(null);
      },
    );

  const logout = async () => {
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setProblem("failed");
      return;
    }
    // Logging out already asked. The reload ends at the login page, which comes back to this design.
    leaving.current = true;
    window.location.reload();
  };

  const list = useMemo(
    () => ({
      designs,
      currentId,
      busy,
      canSaveAs: code !== "",
      saveAs: () => ask({ about: "saveAs" }),
      rename: (design: Design) => ask({ about: "rename", design }),
      remove: (design: Design) => ask({ about: "remove", design }),
    }),
    [designs, currentId, busy, code],
  );

  const close = () => ask(null);
  /** A name dialog shows what went wrong itself; anything else goes under the bar. */
  const naming = asking?.about === "saveAs" || asking?.about === "rename";

  return (
    <StageEditorProvider labels={editorCopy} stock={TRUSS_STOCK} design={opened} onLoad={setComplete} onDesign={setCode}>
      <DesignListContext.Provider value={list}>
        <main className="flex h-svh flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-card px-2">
            <a href="https://tnevents.dk" title={copy.site} className="max-md:hidden">
              <Logo />
            </a>
            <div className="flex min-w-0 flex-1 items-baseline gap-2 md:pl-2">
              <h1 className="truncate font-bold">{current?.name ?? t.untitled}</h1>
              {(current || unsaved) && <span className={cn("shrink-0 text-xs", unsaved ? "text-signal" : "text-muted-foreground")}>{unsaved ? t.unsaved : t.saved}</span>}
            </div>
            <Button size="sm" onClick={save} disabled={busy || !code || !unsaved}>
              <Save aria-hidden />
              {t.save}
            </Button>
            {dock && <LayoutMenu api={dock} onBlocked={() => setProblem("popup")} />}
            <AccountMenu user={user} onPassword={() => ask({ about: "password" })} onLogout={() => (unsaved ? ask({ about: "logout" }) : logout())} />
          </header>

          {defaultPassword && (
            <button type="button" onClick={() => ask({ about: "password" })} className="shrink-0 bg-signal px-3 py-2 text-left font-bold text-ink">
              {copy.account.defaultWarning}
            </button>
          )}
          {((problem && !naming) || (!complete && current)) && (
            <div className="shrink-0 border-b bg-card px-3 py-2">
              {problem && !naming && <ErrorText problem={problem} />}
              {!complete && current && (
                <p role="alert" className="text-signal">
                  {t.incomplete}
                </p>
              )}
            </div>
          )}

          {/* Isolated, so dockview's own stacking stays under dialogs and menus. */}
          <div className="isolate min-h-0 flex-1">
            <Dock onReady={setDock} />
          </div>
        </main>

        {asking?.about === "saveAs" && <NameDialog title={t.saveAs} submit={t.save} busy={busy} error={problem && <ErrorText problem={problem} />} onSubmit={saveAsNew} onClose={close} />}
        {asking?.about === "rename" && (
          <NameDialog title={t.rename} submit={t.save} initial={asking.design.name} busy={busy} error={problem && <ErrorText problem={problem} />} onSubmit={(name) => rename(asking.design, name)} onClose={close} />
        )}
        {asking?.about === "remove" && <ConfirmDialog title={t.remove} question={t.confirmRemove(asking.design.name)} confirm={t.remove} onConfirm={() => remove(asking.design)} onClose={close} />}
        {asking?.about === "overwrite" && (
          <ConfirmDialog title={t.overwrite} question={t.confirmOverwrite(asking.design.name)} confirm={t.overwrite} onConfirm={() => overwrite(asking.design)} onClose={close} />
        )}
        {asking?.about === "logout" && <ConfirmDialog title={copy.account.logout} question={copy.account.confirmLogout} confirm={copy.account.logout} onConfirm={logout} onClose={close} />}
        {asking?.about === "password" && <PasswordDialog onChanged={() => setDefaultPassword(false)} onClose={close} />}
      </DesignListContext.Provider>
    </StageEditorProvider>
  );
}
