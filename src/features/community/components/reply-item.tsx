"use client";

import { Square, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { CachedReply } from "@/core/data";

import { useSentencePlayer } from "../hooks/use-sentence-player";
import { ReportButton } from "./report-button";
import { SentenceText } from "./sentence-text";

export function ReplyItem({ reply, next }: { reply: CachedReply; next: string }) {
  const t = useTranslations("community");
  const player = useSentencePlayer({ text: reply.body });
  const playing = player.status === "playing" || player.status === "paused";

  return (
    <article className="space-y-3 rounded-3xl border border-border bg-card p-4">
      <p className="text-base font-bold text-muted-foreground">
        {t("by", { alias: reply.authorAlias })}
        {reply.isVerifiedProfessional ? ` · ${t("professionalBadge")}` : ""}
      </p>
      <SentenceText player={player} className="text-lg" />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="xl"
          className="h-14 px-5 text-lg"
          aria-pressed={playing}
          aria-label={
            playing ? t("stopListen") : t("replyListen", { alias: reply.authorAlias })
          }
          disabled={!player.supported}
          onClick={() => (playing ? player.stop() : player.play())}
        >
          {playing ? <Square aria-hidden /> : <Volume2 aria-hidden />}
          {playing ? t("stopListen") : t("listen")}
        </Button>
        <ReportButton target={{ replyId: reply.id }} next={next} />
      </div>
    </article>
  );
}
