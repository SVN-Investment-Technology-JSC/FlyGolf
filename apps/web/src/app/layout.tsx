import type { Metadata } from "next";
// Inter là font thương hiệu (mockup, PRD mục 10), xem AGENTS.md. unslop-anything-ignore default-font
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "FlyGolf",
  description: "Portal đối tác sân và trang quản trị FlyGolf",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
