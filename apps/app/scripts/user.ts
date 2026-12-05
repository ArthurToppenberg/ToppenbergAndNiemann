// Accounts for tn app. There is no sign-up page: apart from the admin account a new database starts
// with, this is how they are made.
//
//   user add <username> <name>   makes an account and prints its password
//   user password <username>     gives an account a new password and logs it out everywhere
//   user remove <username>       deletes an account (its designs stay)
//   user list
//
// Run it from the repo: pnpm --filter app user ...   (it works on the production database, see CLAUDE.md)
import { randomBytes } from "node:crypto";
import { createAccount, findAccount, USERNAME } from "../lib/accounts.ts";
import { getAuth } from "../lib/auth.ts";
import { closePool, pool } from "../lib/db.ts";
import { ready } from "../lib/setup.ts";

const newPassword = () => randomBytes(15).toString("base64url");

/** Runs one command. Returns what to complain about, or nothing when it went well. */
async function run([command, rawUsername, ...rest]: string[]): Promise<string | undefined> {
  const username = rawUsername?.trim().toLowerCase();
  const name = rest.join(" ").trim();
  await ready();
  const context = await getAuth().$context;

  if (command === "list") {
    const { rows } = await pool().query('select username, name from "user" order by username');
    for (const user of rows) console.log(`${user.username}\t${user.name}`);
    return;
  }
  if (command === "add" && username && name) {
    if (!USERNAME.test(username)) return "A username is 3-30 letters, digits, dots or underscores";
    if (await findAccount(username)) return `${username} already has an account`;
    const password = newPassword();
    await createAccount(username, name, password);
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
    await context.internalAdapter.deleteUserSessions(user.id);
    console.log(`New password for ${username}: ${password}`);
    return;
  }
  return "Usage: user add <username> <name> | password <username> | remove <username> | list";
}

try {
  const complaint = await run(process.argv.slice(2));
  if (complaint) {
    console.error(complaint);
    process.exitCode = 1;
  }
} finally {
  await closePool();
}
