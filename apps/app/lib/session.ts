// Server only: who is logged in.
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "./auth.ts";
import { ADMIN, ready } from "./setup.ts";

export type User = {
  id: string;
  name: string;
  /** Still on the password the database was seeded with, which anyone can guess. */
  defaultPassword: boolean;
};

async function onDefaultPassword(userId: string) {
  const context = await getAuth().$context;
  const account = await context.internalAdapter.findCredentialAccount(userId);
  return !!account?.password && context.password.verify({ hash: account.password, password: ADMIN.defaultPassword });
}

/** The logged-in user, or null. A visitor without a session cookie never touches the database. */
export const currentUser = cache(async (): Promise<User | null> => {
  if (!(await cookies()).getAll().some((c) => c.name.endsWith("session_token"))) return null;
  await ready();
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, username } = session.user;
  return { id, name, defaultPassword: username === ADMIN.username && (await onDefaultPassword(id)) };
});
