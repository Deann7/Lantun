"use client";

import { ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { SafetyDialog } from "./safety-dialog";

export function SafetyButton() {
  const t = useTranslations("safety");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="secondary"
        className="h-14 tap-target shrink-0 gap-1.5 rounded-2xl bg-danger-soft px-3 text-base font-bold text-foreground hover:bg-danger-soft/80"
        onClick={() => setOpen(true)}
      >
        <ShieldAlert className="size-5 text-destructive" aria-hidden="true" />
        {t("button")}
      </Button>
      <SafetyDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
