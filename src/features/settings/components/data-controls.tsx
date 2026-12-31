"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDataStore } from "@/core/data";

export function DataControls() {
  const t = useTranslations("settings");
  const store = useDataStore();
  const [open, setOpen] = useState(false);

  async function remove() {
    await store.clearAll();
    setOpen(false);
    toast(t("dataDone"));
  }

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-extrabold">{t("data")}</h2>
        <p className="mt-1 text-base text-muted-foreground">{t("dataHint")}</p>
      </div>
      <Button
        variant="destructive"
        size="xl"
        className="w-full text-base"
        onClick={() => setOpen(true)}
      >
        {t("dataDelete")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">
              {t("dataConfirmTitle")}
            </DialogTitle>
            <DialogDescription className="text-base">
              {t("dataConfirmBody")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="xl" onClick={() => setOpen(false)}>
              {t("dataCancel")}
            </Button>
            <Button variant="pressable" size="xl" onClick={() => void remove()}>
              {t("dataConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
