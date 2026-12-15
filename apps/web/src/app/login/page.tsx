import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { SignOutButton } from "@/components/app-shell/user-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "./login-form";
import { signInAsDev } from "@/lib/auth/actions";
import { LanguageSwitch } from "@/i18n/language-switch";
import { homeFor, safeNext, type Role } from "@/lib/auth/roles";
import { devAuthEnabled, getViewer } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("login"))("metaTitle") };
}

const DEV_ROLES: Role[] = ["partner", "admin_manager", "admin_operator", "golfer"];

// Sign in with phone number and OTP (API T06). The fake role buttons exist only in dev.
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = useTranslations("login");
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <LanguageSwitch />
        </div>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginBody({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);

  const t = await getTranslations("login");
  const viewer = await getViewer();
  if (viewer) {
    const home = homeFor(viewer.roles);
    if (home) redirect(next ?? home);
    return (
      <div className="space-y-4">
        <p>{t.rich("golferOnly", { name: viewer.displayName, strong: (chunks) => <strong>{chunks}</strong> })}</p>
        <SignOutButton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <LoginForm next={next} />
      {devAuthEnabled ? <DevRoles next={next} /> : null}
    </div>
  );
}

// Dev only: quick sign-in with a fake cookie, bypassing the API.
function DevRoles({ next }: { next: string | null }) {
  const t = useTranslations();
  return (
    <div className="space-y-4 border-t border-line pt-4">
      <p className="text-sm text-muted-foreground">{t("login.devHint")}</p>
      <div className="flex flex-col gap-2">
        {DEV_ROLES.map((role) => (
          <form key={role} action={signInAsDev}>
            <input type="hidden" name="role" value={role} />
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <Button type="submit" variant={role === "golfer" ? "outline" : "default"} className="w-full">
              {t("login.devRole", { role: t(`roles.${role}`) })}
            </Button>
          </form>
        ))}
      </div>
    </div>
  );
}
