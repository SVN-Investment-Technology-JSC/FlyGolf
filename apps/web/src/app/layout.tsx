import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
// Inter là font thương hiệu (mockup, PRD mục 10), xem AGENTS.md. unslop-anything-ignore default-font
import { Inter } from "next/font/google";
import { Suspense, type ReactNode } from "react";

import { HtmlLang } from "@/i18n/html-lang";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: "FlyGolf", description: t("description") };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {/* Ngôn ngữ đọc từ cookie nên phần dưới nằm trong <Suspense> (cacheComponents, 0005). */}
        <Suspense>
          <I18n>{children}</I18n>
        </Suspense>
      </body>
    </html>
  );
}

async function I18n({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider>
      <HtmlLang />
      {children}
    </NextIntlClientProvider>
  );
}
