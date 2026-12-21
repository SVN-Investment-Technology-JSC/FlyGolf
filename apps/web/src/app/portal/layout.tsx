import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

import { AppShell } from "@/components/app-shell/app-shell";
import { CLIENT_KEYS, PORTAL_CLIENT_KEYS, pickMessages } from "@/i18n/client-messages";

export default async function PortalLayout({ children }: LayoutProps<"/portal">) {
  // Portal forms need their own text; it is added here so /login and /admin do not carry it (0004-N2).
  const messages = pickMessages((await getMessages()) as Record<string, unknown>, [...CLIENT_KEYS, ...PORTAL_CLIENT_KEYS]);
  return (
    <NextIntlClientProvider messages={messages}>
      <AppShell area="portal">{children}</AppShell>
    </NextIntlClientProvider>
  );
}
