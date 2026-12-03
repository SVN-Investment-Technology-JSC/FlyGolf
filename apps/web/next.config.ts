import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Biên dịch gói TypeScript dùng chung trong monorepo
  transpilePackages: ["@flygolf/tokens"],
  cacheComponents: true,
  partialPrefetching: true,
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
