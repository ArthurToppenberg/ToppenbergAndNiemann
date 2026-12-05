// Accounts for tn app. There is no sign-up page: apart from the admin account a new database starts
// with, they are made here or by someone logged in, from their menu in tn app.
//
//   user add <username>          makes an account and prints its password
//   user password <username>     gives an account a new password and logs it out everywhere
//                                (either password has to be changed at the next login)
//   user remove <username>       deletes an account (the universes stay)
//   user list
//
// Run it from the repo: pnpm --filter app user ...   (it works on the production database, see CLAUDE.md)
import { randomBytes } from "node:crypto";
import { closeDb, db } from "@app/db";
import { loadDbEnv } from "@app/db/env";
import { createAccount, findAccount, USERNAME } from "../lib/accounts.ts";
import { getAuth } from "../lib/auth.ts";

const newPassword = () => randomBytes(15).toString("base64url");

/** Runs one command. Returns what to complain about, or nothing when it went well. */
async function run([command, rawUsername]: string[]): Promise<string | undefined> {
  const username = rawUsername?.trim().toLowerCase();
  const context = await getAuth().$context;

  if (command === "list") {
    for (const user of await db().user.findMany({ orderBy: { username: "asc" } })) console.log(user.username);
    return;
  }
  if (command === "add" && username) {
    if (!USERNAME.test(username)) return "A username is 3-30 letters, digits, dots or underscores";
    if (await findAccount(username)) return `${username} already has an account`;
    const password = newPassword();
    await createAccount(username, password);
    console.log(`Account made for ${username}\nPassword: ${password}`);
    return;
  }
  if ((command === "password" || command === "remove") && username) {
    const user = await findAccount(username);
    if (!user) return `No account for ${username}`;
    if (command === "remove") {
      await context.internalAdapter.deleteUser(user.id);
      console.log(`Removed ${username}`);
      return;
    }
    const password = newPassword();
    await context.internalAdapter.updatePassword(user.id, await context.password.hash(password));
    await context.internalAdapter.updateUser(user.id, { mustChangePassword: true });
    await context.internalAdapter.deleteUserSessions(user.id);
    console.log(`New password for ${username}: ${password}`);
    return;
  }
  return "Usage: user add <username> | password <username> | remove <username> | list";
}

loadDbEnv();
try {
  const complaint = await run(process.argv.slice(2));
  if (complaint) {
    console.error(complaint);
    process.exitCode = 1;
  }
} finally {
  await closeDb();
}
