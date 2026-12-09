import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export default function Home() {
  const t = useTranslations("home");
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-card p-6">
        <h1 className="text-2xl font-bold">FlyGolf</h1>
        <p className="text-muted-foreground">{t("lead")}</p>
        <div className="flex flex-col gap-2">
          <Button asChild size="lg">
            <Link href="/portal/requests">{t("portal")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/admin/partners">{t("admin")}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
