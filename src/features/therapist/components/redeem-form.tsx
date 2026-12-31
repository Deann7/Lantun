"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { redeemCodeAction, type RedeemState } from "../actions";

const initial: RedeemState = { status: "idle" };

export function RedeemForm() {
  const t = useTranslations("therapist");
  const [state, action, pending] = useActionState(redeemCodeAction, initial);

  return (
    <form
      action={action}
      className="space-y-3 rounded-2xl border border-border bg-card p-4"
    >
      <div>
        <h2 className="text-lg font-bold">{t("redeemTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("redeemHint")}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor="code">{t("codeLabel")}</Label>
          <Input
            id="code"
            name="code"
            maxLength={6}
            autoComplete="off"
            autoCapitalize="characters"
            className="h-11 w-40 font-mono tracking-widest uppercase"
          />
        </div>
        <Button type="submit" disabled={pending} className="h-11">
          {t("redeem")}
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm font-bold">
        {state.status === "ok" ? t("redeemOk") : null}
        {state.status === "invalid" || state.status === "error" ? (
          <span className="text-destructive">{t("redeemInvalid")}</span>
        ) : null}
        {state.status === "forbidden" ? (
          <span className="text-destructive">{t("redeemForbidden")}</span>
        ) : null}
      </p>
    </form>
  );
}
