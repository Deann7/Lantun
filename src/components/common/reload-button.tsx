"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export function ReloadButton({ label }: { label?: string }) {
  const t = useTranslations("common");

  return (
    <Button variant="pressable" size="xl" onClick={() => window.location.reload()}>
      {label ?? t("retry")}
    </Button>
  );
}
