// Making and finding accounts on the server side. Better Auth has no public way to do it with sign-up
// turned off, so these go through its internal adapter. Nothing from Next in here.
import { getAuth } from "./auth.ts";

export const USERNAME = /^[a-z0-9_.]{3,30}$/;

/** The account a new database starts with (made by a migration in @app/db). */
export const ADMIN = { username: "admin", defaultPassword: "admin" };

// Better Auth wants an email on every user. Logging in is by username, and .invalid never delivers.
const emailFor = (username: string) => `${username}@tnapp.invalid`;

export async function findAccount(username: string) {
  const { adapter } = await getAuth().$context;
  return adapter.findOne<{ id: string; username: string }>({ model: "user", where: [{ field: "username", value: username }] });
}

/** Does nothing for whatever part of the account already exists. */
export async function createAccount(username: string, name: string, password: string) {
  const context = await getAuth().$context;
  const user =
    (await findAccount(username)) ??
    (await context.internalAdapter.createUser(
      { email: emailFor(username), emailVerified: true, name, username, displayUsername: username },
      { method: "admin" },
    ));
  if (await context.internalAdapter.findCredentialAccount(user.id)) return;
  await context.internalAdapter.linkAccount({ userId: user.id, accountId: user.id, providerId: "credential", password: await context.password.hash(password) });
}

/** Changes the username and logs the user out everywhere. The caller checks that the name is free. */
export async function changeUsername(userId: string, username: string) {
  const { internalAdapter } = await getAuth().$context;
  // The email follows, so the old username is free for a new account.
  await internalAdapter.updateUser(userId, { username, displayUsername: username, email: emailFor(username) });
  await internalAdapter.deleteUserSessions(userId);
}
