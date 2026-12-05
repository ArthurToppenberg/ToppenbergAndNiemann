import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { editorCopy } from "@app/stage-3d/editor-copy";
import { listDesigns } from "../lib/designs.ts";
import { editorHref } from "../lib/input.ts";
import { currentUser } from "../lib/session.ts";
import { Workspace } from "./Workspace";

export const metadata: Metadata = { title: editorCopy.title, description: editorCopy.description };

/** The truss editor, for logged-in users only. `?id=` is the saved design that is open. */
export default async function EditorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await searchParams;
  // With the database down nobody can be told apart, so that ends at the login page too.
  const user = await currentUser().catch((error) => {
    console.error("Reading the session failed", error);
    return null;
  });
  if (!user) redirect(editorHref(id, "/login"));
  const designs = await listDesigns();
  const open = designs.find((d) => String(d.id) === id);
  // The key: a different saved design is a different editor.
  return <Workspace key={open?.id ?? "new"} user={user} saved={designs} openId={open?.id ?? null} />;
}
