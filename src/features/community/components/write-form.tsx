"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth";

import { useOnline } from "../hooks/use-online";
import { createPost } from "../lib/gateway";
import {
  BODY_MAX,
  type Guideline,
  GUIDELINES,
  type PostErrorKey,
  type Section,
  SECTIONS,
  TITLE_MAX,
  validatePostDraft,
} from "../lib/validation";
import { fieldClass } from "./field-class";
import { LoginPrompt } from "./login-prompt";

const SECTION_LABEL = { cerita: "tabCerita", ilmu: "tabIlmu" } as const;
const GUIDELINE_LABEL = {
  names: "guidelineNames",
  hospital: "guidelineHospital",
  medical: "guidelineMedical",
} as const;
const ERROR_LABEL = {
  title: "titleError",
  body: "bodyError",
  link: "linkError",
  checklist: "checklistError",
} as const;

export function WriteForm() {
  const t = useTranslations("community");
  const { configured, loading, user } = useAuth();
  const online = useOnline();
  const [section, setSection] = useState<Section>("cerita");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [checked, setChecked] = useState<Guideline[]>([]);
  const [errors, setErrors] = useState<PostErrorKey[]>([]);
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<"thanks" | "rateLimit" | "error" | null>(null);

  if (!configured) {
    return <p className="text-lg font-semibold">{t("notConfigured")}</p>;
  }
  if (loading) return null;
  if (!user) {
    return (
      <LoginPrompt message={t("loginNeeded")} next="/komunitas/tulis" showReadLink />
    );
  }
  if (!online) {
    return (
      <p
        role="alert"
        className="rounded-3xl border border-border bg-card p-5 text-lg font-semibold"
      >
        {t("offlineWrite")}
      </p>
    );
  }

  if (outcome === "thanks") {
    return (
      <div
        role="status"
        className="space-y-4 rounded-3xl border border-border bg-card p-6"
      >
        <p className="text-xl font-bold text-balance">{t("thanks")}</p>
        <Button
          variant="outline"
          size="xl"
          className="h-14 text-lg"
          onClick={() => {
            setOutcome(null);
            setTitle("");
            setBody("");
            setChecked([]);
          }}
        >
          {t("writeAnother")}
        </Button>
      </div>
    );
  }

  function toggle(guideline: Guideline) {
    setChecked((prev) =>
      prev.includes(guideline)
        ? prev.filter((g) => g !== guideline)
        : [...prev, guideline],
    );
  }

  async function submit() {
    const found = validatePostDraft({ section, title, body, checked });
    setErrors(found);
    if (found.length > 0) return;
    setSending(true);
    setOutcome(null);
    const result = await createPost({ section, title, body });
    setSending(false);
    setOutcome(result === "ok" ? "thanks" : result);
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 text-lg font-bold">{t("sectionLabel")}</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SECTIONS.map((value) => (
            <label
              key={value}
              className="flex tap-target cursor-pointer items-center gap-3 rounded-2xl border-2 border-input bg-card px-4 text-lg font-bold has-checked:border-primary-pressed has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name="section"
                value={value}
                checked={section === value}
                onChange={() => setSection(value)}
                className="size-5 accent-[var(--primary-pressed)]"
              />
              {t(SECTION_LABEL[value])}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="post-title" className="block text-lg font-bold">
          {t("titleLabel")}
        </label>
        <input
          id="post-title"
          value={title}
          maxLength={TITLE_MAX}
          aria-describedby="post-title-hint"
          aria-invalid={errors.includes("title")}
          onChange={(event) => setTitle(event.target.value)}
          className={fieldClass}
        />
        <p id="post-title-hint" className="text-base text-muted-foreground">
          {t("titleHint")}
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="post-body" className="block text-lg font-bold">
          {t("bodyLabel")}
        </label>
        <textarea
          id="post-body"
          value={body}
          rows={8}
          maxLength={BODY_MAX}
          aria-describedby="post-body-hint"
          aria-invalid={errors.includes("body")}
          onChange={(event) => setBody(event.target.value)}
          className={fieldClass}
        />
        <p id="post-body-hint" className="text-base text-muted-foreground">
          {t("bodyHint")}
        </p>
      </div>

      <fieldset className="space-y-2 rounded-3xl border border-border bg-card p-4">
        <legend className="px-2 text-lg font-bold">{t("guidelinesTitle")}</legend>
        {GUIDELINES.map((guideline) => (
          <label
            key={guideline}
            className="flex tap-target cursor-pointer items-center gap-3 rounded-2xl px-2 text-lg has-focus-visible:ring-3 has-focus-visible:ring-ring"
          >
            <input
              type="checkbox"
              checked={checked.includes(guideline)}
              onChange={() => toggle(guideline)}
              className="size-6 shrink-0 accent-[var(--primary-pressed)]"
            />
            {t(GUIDELINE_LABEL[guideline])}
          </label>
        ))}
      </fieldset>

      <div role="alert" aria-live="assertive" className="space-y-1">
        {errors.map((key) => (
          <p key={key} className="text-base font-bold text-destructive">
            {t(ERROR_LABEL[key])}
          </p>
        ))}
        {outcome === "rateLimit" ? (
          <p className="text-base font-bold text-destructive">{t("rateLimit")}</p>
        ) : null}
        {outcome === "error" ? (
          <p className="text-base font-bold text-destructive">{t("sendError")}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="pressable"
        size="xl"
        className="w-full sm:w-auto"
        disabled={sending}
      >
        {sending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
