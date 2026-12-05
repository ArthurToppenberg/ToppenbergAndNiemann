import path from "node:path";
import type { NextConfig } from "next";
import { securityHeaders } from "../../packages/ui/src/security-headers.ts";

const nextConfig: NextConfig = {
  output: "standalone",
  // Monorepo: trace files from the repo root, or the workspace packages are left out.
  outputFileTracingRoot: path.join(import.meta.dirname, "../../"),
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
