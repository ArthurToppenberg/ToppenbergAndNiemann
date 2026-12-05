import { notFound } from "next/navigation";
import { getUniverse } from "@app/db";
import { isId } from "../../../../lib/input.ts";
import { isSectionSlug, sectionPath } from "../../../../lib/sections.ts";
import { requireUser } from "../../../../lib/session.ts";
import { Universe } from "../../../Universe";

/**
 * An open universe, for logged-in users only. This is the one time it is fetched: moving between its
 * sections happens in the browser.
 */
export default async function UniversePage({ params }: { params: Promise<{ id: string; section?: string[] }> }) {
  const { id: rawId, section = [] } = await params;
  const id = Number(rawId);
  const slug = section[0] ?? "";
  if (!isId(id) || section.length > 1 || !isSectionSlug(slug)) notFound();
  const user = await requireUser(sectionPath(id, slug));
  const universe = await getUniverse(id);
  if (!universe) notFound();
  return <Universe key={universe.id} user={user} universe={universe} />;
}
