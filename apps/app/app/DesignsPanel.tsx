"use client";

import { createContext, useContext } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@app/ui/components/button";
import { cn } from "@app/ui/lib/utils";
import { copy } from "../lib/copy.ts";
import type { Design } from "../lib/designs.ts";
import { editorHref } from "../lib/input.ts";

const t = copy.designs;

/** What the panel shows and asks for. The workspace does the work. */
export type DesignList = {
  designs: Design[];
  currentId: number | null;
  busy: boolean;
  /** There is something on screen that could be saved as a new design. */
  canSaveAs: boolean;
  saveAs: () => void;
  rename: (design: Design) => void;
  remove: (design: Design) => void;
};

export const DesignListContext = createContext<DesignList | null>(null);

/** The team's saved designs. */
export function DesignsPanel() {
  const list = useContext(DesignListContext);
  if (!list) return null;
  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto overscroll-contain bg-card p-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" className="grow" disabled={list.busy || !list.canSaveAs} onClick={list.saveAs}>
          <Plus aria-hidden />
          {t.saveAs}
        </Button>
        {/* A full page load: the editor starts over empty. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={buttonVariants({ size: "sm", variant: "outline", className: "grow" })}>
          {t.blank}
        </a>
      </div>

      <ul className="flex flex-col gap-1">
        {list.designs.map((d) => (
          <li key={d.id} className={cn("flex items-center gap-1 p-2", d.id === list.currentId ? "bg-accent" : "bg-muted")}>
            {/* A full page load: the editor starts over with this design. */}
            <a href={editorHref(d.id)} aria-current={d.id === list.currentId ? "page" : undefined} className="min-w-0 flex-1 hover:text-signal">
              <span className="block truncate font-bold">{d.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {new Date(d.updatedAt).toLocaleDateString("da-DK")}
                {d.updatedBy && ` ${t.by} ${d.updatedBy}`}
              </span>
            </a>
            <Button size="icon-sm" variant="ghost" title={t.rename} aria-label={`${t.rename}: ${d.name}`} onClick={() => list.rename(d)}>
              <Pencil aria-hidden />
            </Button>
            <Button size="icon-sm" variant="ghost" title={t.remove} aria-label={`${t.remove}: ${d.name}`} disabled={list.busy} onClick={() => list.remove(d)}>
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      {list.designs.length === 0 && <p className="text-muted-foreground">{t.empty}</p>}
    </div>
  );
}
