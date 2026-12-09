import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Ngôn ngữ đọc từ cookie, URL không đổi (0005).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Đóng gói Docker: gom file chạy tối thiểu; root là gốc monorepo để kéo cả packages/*
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  // Biên dịch gói TypeScript dùng chung trong monorepo
  transpilePackages: ["@flygolf/tokens"],
  cacheComponents: true,
  // Vào khu vực thì mở mục đầu của menu (redirect chạy trước proxy.ts).
  // Chạy web riêng ở :3000 (không qua gateway): chuyển /api/* sang API. Qua gateway thì nginx đã tách trước.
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
