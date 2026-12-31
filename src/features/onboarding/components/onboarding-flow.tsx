"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Kiki } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useDataStore } from "@/core/data";

import {
  parseBirthYear,
  type ProfileFormValues,
  type ScreeningAnswer,
  screeningPassed,
} from "../lib/profile-form";
import { ProfileStep } from "./profile-step";
import { ScreeningStep } from "./screening-step";
import { TasteStep, type TasteValue } from "./taste-step";

const TOTAL = 5;

export function OnboardingFlow() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const store = useDataStore();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<ProfileFormValues>({ alias: "", birthYear: "" });
  const [taste, setTaste] = useState<TasteValue>({ genres: [], artists: [] });
  const [passed, setPassed] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function finish() {
    setSaving(true);
    setFailed(false);
    try {
      const now = Date.now();
      await store.profile.save({
        id: "me",
        alias: profile.alias.trim(),
        birthYear: parseBirthYear(profile.birthYear),
        level: "A",
        mode: "karaoke",
        favoriteGenres: taste.genres,
        favoriteArtists: taste.artists,
        screeningPassed: passed,
        onboardedAt: now,
        remotePatientId: null,
        syncedPlan: null,
        updatedAt: now,
      });
      router.replace("/home");
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  const answered = (answers: ScreeningAnswer[]) => {
    setPassed(screeningPassed(answers));
    setStep(4);
  };

  return (
    <section className="space-y-6 text-[1.125rem]">
      <div className="space-y-2">
        <p className="text-sm font-bold text-muted-foreground" aria-live="polite">
          {t("step", { current: step + 1, total: TOTAL })}
        </p>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-primary" : "bg-border"}`}
            />
          ))}
        </div>
      </div>

      <div key={step} className="animate-rise space-y-6">
        {step === 1 || step === 2 || step === 3 ? (
          <Kiki
            pose={step === 1 ? "wave" : step === 2 ? "sing" : "listen"}
            className="mx-auto size-24"
          />
        ) : null}

        {step === 0 ? (
          <div className="space-y-5 text-center">
            <Kiki pose="wave" className="mx-auto size-44" />
            <h1 className="text-3xl font-extrabold tracking-tight text-balance">
              {t("welcomeTitle")}
            </h1>
            <p>{t("welcomeBody")}</p>
            <p className="text-muted-foreground">{t("forCaregiver")}</p>
            <Button
              variant="pressable"
              size="xl"
              className="w-full"
              onClick={() => setStep(1)}
            >
              {t("next")}
            </Button>
          </div>
        ) : null}

        {step === 1 ? (
          <ProfileStep
            initial={profile}
            onBack={() => setStep(0)}
            onNext={(values) => {
              setProfile(values);
              setStep(2);
            }}
          />
        ) : null}

        {step === 2 ? (
          <TasteStep
            initial={taste}
            onBack={() => setStep(1)}
            onNext={(value) => {
              setTaste(value);
              setStep(3);
            }}
          />
        ) : null}

        {step === 3 ? (
          <ScreeningStep onBack={() => setStep(2)} onNext={answered} />
        ) : null}

        {step === 4 ? (
          <div className="space-y-5 text-center">
            <Kiki pose={passed ? "cheer" : "idle"} className="mx-auto size-40" />
            <h2 className="text-2xl font-extrabold">
              {passed ? t("resultOkTitle") : t("resultCareTitle")}
            </h2>
            <p>{passed ? t("resultOkBody") : t("resultCareBody")}</p>
            <p className="text-muted-foreground">{t("earphoneTip")}</p>
            {failed ? (
              <p role="alert" className="font-bold text-destructive">
                {t("saveError")}
              </p>
            ) : null}
            <Button
              variant="pressable"
              size="xl"
              className="w-full"
              disabled={saving}
              onClick={finish}
            >
              {t("start")}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
