"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth";

import { useOnline } from "../hooks/use-online";
import { createReply } from "../lib/gateway";
import { REPLY_MAX, validateReply } from "../lib/validation";
import { fieldClass } from "./field-class";
import { LoginPrompt } from "./login-prompt";

type Feedback = "thanks" | "length" | "link" | "rateLimit" | "error" | null;

export function ReplyForm({ postId, next }: { postId: string; next: string }) {
  const t = useTranslations("community");
  const { user, loading } = useAuth();
  const online = useOnline();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  if (loading) return null;
  if (!user) {
    return (
      <LoginPrompt message={t("loginNeeded")} next={next} loginLabel={t("replyLogin")} />
    );
  }
  if (!online) {
    return <p className="text-lg font-semibold">{t("offlineWrite")}</p>;
  }

  async function submit() {
    const check = validateReply(body);
    if (check !== "ok") {
      setFeedback(check);
      return;
    }
    setSending(true);
    const result = await createReply(postId, body);
    setSending(false);
    if (result === "ok") {
      setBody("");
      setFeedback("thanks");
    } else {
      setFeedback(result);
    }
  }

  const message =
    feedback === "thanks"
      ? t("replyThanks")
      : feedback === "length"
        ? t("replyHint")
        : feedback === "link"
          ? t("linkError")
          : feedback === "rateLimit"
            ? t("rateLimit")
            : feedback === "error"
              ? t("sendError")
              : null;

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label className="block space-y-2 text-lg font-bold">
        {t("replyLabel")}
        <textarea
          value={body}
          rows={3}
          maxLength={REPLY_MAX}
          aria-describedby="reply-hint"
          onChange={(event) => setBody(event.target.value)}
          className={fieldClass}
        />
      </label>
      <p id="reply-hint" className="text-base text-muted-foreground">
        {t("replyHint")}
      </p>
      <Button
        type="submit"
        variant="pressable"
        size="xl"
        className="h-14 text-lg"
        disabled={sending}
      >
        {t("replySubmit")}
      </Button>
      <p
        role="status"
        aria-live="polite"
        className={
          feedback === "thanks" || feedback === null
            ? "text-base font-bold"
            : "text-base font-bold text-destructive"
        }
      >
        {message}
      </p>
    </form>
  );
}
