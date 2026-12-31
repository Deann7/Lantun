"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const STOP_SESSION_EVENT = "lantun:stop-session";

export function SafetyDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("safety");
  const router = useRouter();

  function stopSession() {
    window.dispatchEvent(new CustomEvent(STOP_SESSION_EVENT));
    onOpenChange(false);
    toast(t("stopped"));
    router.push("/home");
  }

  const signs = [t("face"), t("arm"), t("speech"), t("time")];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold">{t("title")}</DialogTitle>
          <DialogDescription className="text-base">{t("description")}</DialogDescription>
        </DialogHeader>

        <Button variant="pressable" size="xl" className="w-full" onClick={stopSession}>
          {t("stopSession")}
        </Button>

        <a
          href="tel:119"
          className="inline-flex h-16 tap-target items-center justify-center rounded-2xl bg-destructive px-6 text-xl font-bold text-destructive-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {t("call")}
        </a>

        <section className="space-y-2 rounded-2xl bg-danger-soft p-4">
          <h3 className="text-lg font-extrabold">{t("fastTitle")}</h3>
          <ul className="list-disc space-y-1 pl-5 text-base">
            {signs.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
          <p className="pt-1 text-base font-semibold">{t("callNote")}</p>
        </section>
      </DialogContent>
    </Dialog>
  );
}
