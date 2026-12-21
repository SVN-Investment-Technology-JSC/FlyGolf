import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
// Inter is the brand font (mockup, PRD section 10), see AGENTS.md. unslop-anything-ignore default-font
import { Inter } from "next/font/google";
import { Suspense, type ReactNode } from "react";

import { pickMessages } from "@/i18n/client-messages";
import { HtmlLang } from "@/i18n/html-lang";
import { TimeZoneSync } from "@/i18n/time-zone-sync";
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
        {/* Language is read from a cookie, so the part below sits in <Suspense> (cacheComponents, 0005). */}
        <Suspense>
          <I18n>{children}</I18n>
        </Suspense>
      </body>
    </html>
  );
}

async function I18n({ children }: { children: ReactNode }) {
  // Do not send the whole language file to the browser, only the keys of client components (0004-N2).
  const messages = pickMessages((await getMessages()) as Record<string, unknown>);
  return (
    <NextIntlClientProvider messages={messages}>
      <HtmlLang />
      <TimeZoneSync />
      {children}
    </NextIntlClientProvider>
  );
}
