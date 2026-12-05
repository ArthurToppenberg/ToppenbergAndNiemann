import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Locally, DATABASE_URL lives in one place: packages/db/.env.local (not in git). Prisma and the
 * apps load it with this. A variable that is already set wins, and in production there is no file.
 */
export function loadDbEnv() {
  const file = path.join(import.meta.dirname, "../.env.local");
  if (existsSync(file)) process.loadEnvFile(file);
}
