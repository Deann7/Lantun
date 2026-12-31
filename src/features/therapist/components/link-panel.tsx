"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { createSupabaseGateway } from "@/core/data";
import { getBrowserClient } from "@/features/auth";
import { useProfile } from "@/features/onboarding";
import { cn } from "@/lib/utils";

import { useSync } from "../hooks/use-sync";

export function LinkPanel() {
  const t = useTranslations("terpantau");
  const { profile } = useProfile();
  const {
    auth,
    running,
    report,
    syncNow,
    link,
    setConsent,
    deleteServerRecordings,
    canSync,
  } = useSync();
  const [code, setCode] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [codeError, setCodeError] = useState(false);
  const [linkedCount, setLinkedCount] = useState<number | null>(null);
  const patientId = profile?.remotePatientId ?? null;

  useEffect(() => {
    if (!canSync || !patientId) return;
    let active = true;
    createSupabaseGateway(getBrowserClient())
      .linkedTherapistCount(patientId)
      .then((count) => active && setLinkedCount(count))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canSync, patientId, report]);

  const createCode = useCallback(async () => {
    setCodeError(false);
    try {
      const id = await link();
      const { data, error } = await getBrowserClient().rpc("create_invite_code", {
        pid: id,
      });
      if (error || !data) throw new Error("code");
      setCode(data);
    } catch {
      setCodeError(true);
    }
  }, [link]);

  const section = "space-y-4 rounded-3xl border border-border bg-card p-5";

  if (!auth.configured) {
    return (
      <section className={section}>
        <h2 className="text-lg font-extrabold">{t("title")}</h2>
        <p className="text-muted-foreground">{t("notConfigured")}</p>
      </section>
    );
  }

  return (
    <section className={section} aria-labelledby="terpantau-title">
      <div>
        <h2 id="terpantau-title" className="text-lg font-extrabold">
          {t("title")}
        </h2>
        <p className="mt-1 text-base text-muted-foreground">{t("intro")}</p>
      </div>
      <p className="font-bold">
        {linkedCount && linkedCount > 0
          ? t("linked", { count: linkedCount })
          : t("mandiri")}
      </p>

      {!auth.loading && !auth.user ? (
        <Link
          href="/login?next=/settings"
          className={cn(
            buttonVariants({ variant: "pressable", size: "xl" }),
            "w-full text-base",
          )}
        >
          {t("login")}
        </Link>
      ) : null}

      {auth.user?.role === "therapist" ? (
        <>
          <p>{t("therapistAccount")}</p>
          <Link
            href="/therapist"
            className={cn(
              buttonVariants({ variant: "outline", size: "xl" }),
              "w-full text-base",
            )}
          >
            {t("toTherapist")}
          </Link>
        </>
      ) : null}

      {canSync && auth.user ? (
        <>
          <p className="text-sm text-muted-foreground">
            {t("signedInAs", { email: auth.user.email })}
          </p>
          <p className="text-sm text-muted-foreground">{t("consent")}</p>

          <label className="flex min-h-14 items-start gap-3 rounded-2xl bg-muted p-4 text-base">
            <input
              type="checkbox"
              className="mt-1 size-6 shrink-0"
              checked={profile?.recordingConsentAt != null}
              disabled={!profile}
              onChange={(event) => void setConsent(event.target.checked)}
            />
            <span>
              <span className="block font-bold">{t("recordingConsent")}</span>
              <span className="block text-sm text-muted-foreground">
                {t("recordingConsentHint")}
              </span>
            </span>
          </label>

          {code ? (
            <div className="space-y-2 rounded-2xl bg-muted p-4 text-center" role="status">
              <p className="text-sm font-bold text-muted-foreground">{t("codeLabel")}</p>
              <p
                className="text-4xl font-extrabold tracking-[0.3em]"
                aria-label={code.split("").join(" ")}
              >
                {code}
              </p>
              <p className="text-sm">{t("codeHint")}</p>
              <Button
                variant="outline"
                size="xl"
                className="w-full text-base"
                onClick={() => {
                  void navigator.clipboard?.writeText(code);
                  toast(t("copied"));
                }}
              >
                {t("copy")}
              </Button>
            </div>
          ) : null}
          {codeError ? (
            <p role="alert" className="font-bold text-destructive">
              {t("codeError")}
            </p>
          ) : null}

          <Button
            variant="pressable"
            size="xl"
            className="w-full text-base"
            disabled={!profile}
            onClick={createCode}
          >
            {t("createCode")}
          </Button>

          {patientId ? (
            <Button
              variant="outline"
              size="xl"
              className="w-full text-base"
              disabled={running}
              onClick={() => void syncNow()}
            >
              {running ? t("syncing") : t("syncNow")}
            </Button>
          ) : null}

          <div role="status" aria-live="polite">
            {report?.skipped === "not-linked" ? <p>{t("syncNotLinked")}</p> : null}
            {report && !report.skipped && report.errors.length === 0 ? (
              <p>
                {t("syncDone", {
                  sessions: report.sessions,
                  recordings: report.recordings,
                })}
              </p>
            ) : null}
            {report && report.errors.length > 0 ? (
              <p className="font-bold text-destructive">{t("syncError")}</p>
            ) : null}
          </div>

          {patientId ? (
            <Button
              variant="ghost"
              size="xl"
              className="w-full text-base"
              disabled={deleting}
              onClick={() => {
                if (!window.confirm(t("deleteRecordingsConfirm"))) return;
                setDeleting(true);
                deleteServerRecordings()
                  .then((count) => toast(t("deleteRecordingsDone", { count })))
                  .catch(() => toast(t("deleteRecordingsError")))
                  .finally(() => setDeleting(false));
              }}
            >
              {t("deleteRecordings")}
            </Button>
          ) : null}

          <Button
            variant="ghost"
            size="xl"
            className="w-full text-base"
            onClick={() => void auth.signOut()}
          >
            {t("signOut")}
          </Button>
        </>
      ) : null}
    </section>
  );
}
