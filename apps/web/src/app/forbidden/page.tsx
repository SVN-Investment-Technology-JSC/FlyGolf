import type { Metadata } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { SignOutButton } from "@/components/app-shell/user-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { homeFor } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("forbidden"))("metaTitle") };
}

// RoleGate sends users with the wrong role here. A separate page outside the Portal/Admin shell, because showing
// different content in place of the page makes Next dev report an instant navigation check error.
export default function ForbiddenPage() {
  const t = useTranslations("forbidden");
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <section className="w-full max-w-xl space-y-4 rounded-card border border-line bg-card p-6">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("lead")}</p>
        <Suspense fallback={<Skeleton className="h-11 w-64" />}>
          <ForbiddenActions />
        </Suspense>
      </section>
    </main>
  );
}

async function ForbiddenActions() {
  const t = await getTranslations("forbidden");
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <Button asChild>
        <Link href="/login">{t("signIn")}</Link>
      </Button>
    );
  }
  const home = homeFor(viewer.roles);
  return (
    <div className="flex flex-wrap gap-2">
      {home ? (
        <Button asChild>
          <Link href={home}>{t("home")}</Link>
        </Button>
      ) : null}
      <SignOutButton />
    </div>
  );
}
