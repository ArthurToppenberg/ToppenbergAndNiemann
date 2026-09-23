import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Monorepo: without this, output file tracing only inspects apps/web and
  // misses `@app/ui` (workspace:*) and the root pnpm-lock.yaml — the traced
  // standalone server would fail to resolve its own workspace dependency.
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;
