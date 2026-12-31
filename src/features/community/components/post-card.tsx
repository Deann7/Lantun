"use client";

import { Square, Volume2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { CachedPost } from "@/core/data";

import { useSentencePlayer } from "../hooks/use-sentence-player";
import { PostBadges } from "./post-badges";

export function PostCard({ post }: { post: CachedPost }) {
  const t = useTranslations("community");
  const player = useSentencePlayer({ text: `${post.title}. ${post.body}` });
  const playing = player.status === "playing" || player.status === "paused";

  return (
    <article
      aria-labelledby={`post-${post.id}`}
      className="space-y-3 rounded-3xl border border-border bg-card p-4 sm:p-5"
    >
      <PostBadges post={post} />
      <h3
        id={`post-${post.id}`}
        className="text-xl leading-snug font-extrabold text-balance"
      >
        <Link
          href={`/komunitas/${post.id}`}
          className="rounded-md outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
        >
          {post.title}
        </Link>
      </h3>
      <p className="text-base font-semibold text-muted-foreground">
        {t("by", { alias: post.authorAlias })}
        {post.replyCount > 0 ? ` · ${t("replies", { count: post.replyCount })}` : ""}
      </p>
      <p className="line-clamp-2 text-lg leading-relaxed">{post.body}</p>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          variant="pressable"
          size="xl"
          className="h-14 px-6 text-lg"
          aria-pressed={playing}
          aria-label={playing ? t("stopListen") : t("listenTo", { title: post.title })}
          disabled={!player.supported}
          onClick={() => (playing ? player.stop() : player.play())}
        >
          {playing ? <Square aria-hidden /> : <Volume2 aria-hidden />}
          {playing ? t("stopListen") : t("listen")}
        </Button>
        <Link
          href={`/komunitas/${post.id}`}
          className="inline-flex tap-target items-center rounded-full px-4 text-base font-bold text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {t("readMore")}
        </Link>
      </div>
    </article>
  );
}
