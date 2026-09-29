import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships WASM + data files that must be loaded from node_modules at runtime
  serverExternalPackages: ["@electric-sql/pglite"],
  // Runtime migrations (PGlite demo mode) read SQL files from ./drizzle
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  poweredByHeader: false,
};

export default nextConfig;
