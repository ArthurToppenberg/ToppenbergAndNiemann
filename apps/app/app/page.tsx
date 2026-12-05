import { listUniverses } from "@app/db";
import { requireUser } from "../lib/session.ts";
import { Universes } from "./Universes";

/** The universes, for logged-in users only. */
export default async function HomePage() {
  const user = await requireUser("/");
  return <Universes user={user} found={await listUniverses()} />;
}
