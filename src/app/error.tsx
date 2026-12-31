"use client";

import { useTranslations } from "next-intl";

import { Kiki, Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations("common");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <Kiki className="size-28" label={t("kikiLabel")} />
      <h1 className="text-3xl font-extrabold tracking-tight text-balance">
        {t("errorTitle")}
      </h1>
      <p className="text-lg text-muted-foreground">{t("errorBody")}</p>
      <Button variant="pressable" size="xl" onClick={() => retry()}>
        {t("retry")}
      </Button>
    </main>
  );
}
