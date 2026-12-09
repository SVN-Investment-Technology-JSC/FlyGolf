"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section role="alert" className="max-w-xl space-y-4 rounded-card border border-line bg-card p-6">
      <h1 className="text-2xl font-bold">{t("pageError.title")}</h1>
      <p className="text-muted-foreground">{t("pageError.lead")}</p>
      <Button onClick={() => retry()}>{t("common.retry")}</Button>
    </section>
  );
}
