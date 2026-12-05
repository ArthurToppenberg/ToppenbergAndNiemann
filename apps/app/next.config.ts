import path from "node:path";
import type { NextConfig } from "next";
import { loadDbEnv } from "../../packages/db/src/env.ts";
import { securityHeaders } from "../../packages/ui/src/security-headers.ts";

// For `pnpm dev`: the database's address is kept with the database package.
loadDbEnv();

const nextConfig: NextConfig = {
  output: "standalone",
  // Monorepo: trace files from the repo root, or the workspace packages are left out.
  outputFileTracingRoot: path.join(import.meta.dirname, "../../"),
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
