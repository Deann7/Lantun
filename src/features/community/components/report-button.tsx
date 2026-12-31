"use client";

import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth";

import { reportContent } from "../lib/gateway";
import { REPORT_REASONS, type ReportReason } from "../lib/validation";
import { fieldClass } from "./field-class";
import { LoginPrompt } from "./login-prompt";

export type ReportTarget = { postId: string } | { replyId: string };

export function ReportButton({
  target,
  next,
  className,
}: {
  target: ReportTarget;
  next: string;
  className?: string;
}) {
  const t = useTranslations("community");
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  async function submit() {
    setSending(true);
    const result = await reportContent({ target, reason, note });
    setSending(false);
    if (result === "error") {
      toast(t("sendError"));
      return;
    }
    toast(result === "ok" ? t("reportThanks") : t("reportDuplicate"));
    setOpen(false);
    setNote("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "inline-flex tap-target items-center gap-2 rounded-full px-4 text-base font-bold text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
        }
      >
        <Flag aria-hidden className="size-5" />
        {t("report")}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-extrabold">
              {t("reportTitle")}
            </DialogTitle>
            <DialogDescription className="text-base">{t("reportHint")}</DialogDescription>
          </DialogHeader>
          {user ? (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <fieldset className="space-y-2">
                <legend className="sr-only">{t("reportTitle")}</legend>
                {REPORT_REASONS.map((value) => (
                  <label
                    key={value}
                    className="flex tap-target cursor-pointer items-center gap-3 rounded-2xl border-2 border-input px-4 text-lg has-checked:border-primary-pressed has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring"
                  >
                    <input
                      type="radio"
                      name="reason"
                      value={value}
                      checked={reason === value}
                      onChange={() => setReason(value)}
                      className="size-5 accent-[var(--primary-pressed)]"
                    />
                    {t(`reasons.${value}`)}
                  </label>
                ))}
              </fieldset>
              <label className="block space-y-2 text-base font-bold">
                {t("reportNote")}
                <textarea
                  value={note}
                  maxLength={500}
                  rows={3}
                  onChange={(event) => setNote(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  variant="pressable"
                  size="xl"
                  className="h-14 text-lg"
                  disabled={sending}
                >
                  {t("reportSend")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xl"
                  className="h-14 text-lg"
                  onClick={() => setOpen(false)}
                >
                  {t("cancel")}
                </Button>
              </div>
            </form>
          ) : (
            <LoginPrompt
              message={t("loginNeeded")}
              next={next}
              loginLabel={t("reportLogin")}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
