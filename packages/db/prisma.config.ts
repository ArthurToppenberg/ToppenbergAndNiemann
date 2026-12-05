import { defineConfig } from "prisma/config";
import { loadDbEnv } from "./src/env.ts";

loadDbEnv();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.ts" },
  // Empty in builds, which only generate the client and never connect.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
