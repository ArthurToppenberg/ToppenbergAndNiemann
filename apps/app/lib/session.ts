// Server only: who is logged in.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth.ts";
import { withNext } from "./input.ts";

export type User = {
  id: string;
  username: string;
  /** On a password that was handed out. */
  mustChangePassword: boolean;
};

/** The logged-in user, or null. A visitor without a session cookie never touches the database. */
export const currentUser = cache(async (): Promise<User | null> => {
  if (!(await cookies()).getAll().some((c) => c.name.endsWith("session_token"))) return null;
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, username, mustChangePassword } = session.user;
  // Every account has one: they are only made with it.
  return { id, username: username!, mustChangePassword };
});

/**
 * The logged-in user, with a password of their own. Anyone else is sent to the login page or to change
 * the password they were handed, and both lead back to `next`.
 */
export async function requireUser(next: string = "/"): Promise<User> {
  // With the database down nobody can be told apart, so that ends at the login page too.
  const user = await currentUser().catch((error) => {
    console.error("Reading the session failed", error);
    return null;
  });
  if (!user) redirect(withNext("/login", next));
  if (user.mustChangePassword) redirect(withNext("/password", next));
  return user;
}
