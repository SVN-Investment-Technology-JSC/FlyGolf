import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Language is read from a cookie; the URL does not change (0005).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Docker packaging: collect the minimal runtime files; root is the monorepo root so packages/* is included
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  // Transpile the shared TypeScript packages in the monorepo
  transpilePackages: ["@flygolf/tokens"],
  cacheComponents: true,
  // Entering an area opens the first menu item (redirects run before proxy.ts).
  // Running the web alone on :3000 (no gateway): forward /api/* to the API. Behind the gateway, nginx splits it first.
  async rewrites() {
    const api = process.env.API_BASE_URL ?? "http://localhost:3333";
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
  async redirects() {
    return [
      { source: "/portal", destination: "/portal/requests", permanent: false },
      { source: "/admin", destination: "/admin/partners", permanent: false },
    ];
  },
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

export default withNextIntl(nextConfig);
