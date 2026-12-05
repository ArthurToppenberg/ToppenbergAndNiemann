// `pnpm db:migrate <name>`: has Prisma write a migration for the changes in schema.prisma, with
// `prisma migrate dev --create-only`. That command may offer to reset the database it runs on, so it
// gets a throwaway Postgres, never the real one. Apply the result with `pnpm db:deploy`.
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";

const name = process.argv[2];
if (!name) {
  console.error("Usage: pnpm db:migrate <name>");
  process.exit(1);
}

const docker = (...args: string[]) => execFileSync("docker", args, { encoding: "utf8" }).trim();
const id = docker("run", "-d", "--rm", "-e", "POSTGRES_PASSWORD=throwaway", "-p", "127.0.0.1::5432", "postgres:17-alpine");
try {
  const port = docker("port", id, "5432/tcp").split(":").at(-1);
  // Over TCP: the server Postgres runs while initialising only listens on its socket.
  const ready = () => spawnSync("docker", ["exec", id, "pg_isready", "-q", "-h", "127.0.0.1", "-U", "postgres"]).status === 0;
  for (let tries = 0; !ready(); tries++) {
    if (tries > 100) throw new Error("The throwaway database did not start");
    await new Promise((done) => setTimeout(done, 300));
  }
  const result = spawnSync("prisma", ["migrate", "dev", "--create-only", "--name", name], {
    cwd: path.join(import.meta.dirname, ".."),
    stdio: "inherit",
    // A variable that is set wins over .env.local, which points at the real database.
    env: { ...process.env, DATABASE_URL: `postgresql://postgres:throwaway@127.0.0.1:${port}/postgres` },
  });
  process.exitCode = result.status ?? 1;
} finally {
  docker("rm", "-f", "-v", id);
}
