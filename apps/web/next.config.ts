import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Biên dịch gói TypeScript dùng chung trong monorepo
  transpilePackages: ["@flygolf/tokens"],
  cacheComponents: true,
  // Vào khu vực thì mở mục đầu của menu (redirect chạy trước proxy.ts).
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

export default nextConfig;
