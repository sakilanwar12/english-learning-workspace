import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This is a session-authenticated application: every workspace and API request
  // depends on cookies and must render at request time. Caching personal data or
  // forcing Suspense boundaries around auth would add risk without a benefit.
  cacheComponents: false,
  partialPrefetching: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
