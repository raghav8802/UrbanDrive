import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@urban/core", "@urban/db"],
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  // The built-in database is only for local use, so it is left out of what Vercel deploys.
  outputFileTracingExcludes: { "*": ["../../node_modules/@electric-sql/pglite/**"] },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};
export default config;
