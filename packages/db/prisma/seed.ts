// `prisma db seed`: a database without accounts gets admin / admin. Does nothing otherwise.
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { closeDb, db } from "../src/client.ts";

if (await db().user.count()) {
  console.log("There are accounts already: nothing to seed");
} else {
  const id = randomUUID();
  await db().user.create({
    data: {
      id,
      name: "Admin",
      // Better Auth wants an email on every user. Logging in is by username, and .invalid never delivers.
      email: "admin@tnapp.invalid",
      emailVerified: true,
      username: "admin",
      displayUsername: "admin",
      accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password: await hashPassword("admin"), updatedAt: new Date() } },
    },
  });
  console.log("Made the account admin / admin");
}
await closeDb();
