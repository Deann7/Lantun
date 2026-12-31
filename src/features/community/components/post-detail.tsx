"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type CachedPostDetail, useDataStore } from "@/core/data";

import { useCachedResource } from "../hooks/use-cached-resource";
import { useOnline } from "../hooks/use-online";
import { useSentencePlayer } from "../hooks/use-sentence-player";
import { fetchPostDetail } from "../lib/gateway";
import { PlayerControls } from "./player-controls";
import { PostBadges } from "./post-badges";
import { ReplyForm } from "./reply-form";
import { ReplyItem } from "./reply-item";
import { ReportButton } from "./report-button";
import { SentenceText } from "./sentence-text";

function BackLink() {
  const t = useTranslations("community");
  return (
    <Link
      href="/komunitas"
      className="inline-flex tap-target items-center gap-2 rounded-full pr-4 text-base font-bold text-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
    >
      <ArrowLeft aria-hidden className="size-5" />
      {t("back")}
    </Link>
  );
}

function Detail({ detail }: { detail: CachedPostDetail }) {
  const t = useTranslations("community");
  const { post, replies } = detail;
  const next = `/komunitas/${post.id}`;
  const player = useSentencePlayer({ text: `${post.title}. ${post.body}` });

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <PostBadges post={post} />
        <h1 className="text-3xl leading-tight font-extrabold text-balance">
          {post.title}
        </h1>
        <p className="text-base font-semibold text-muted-foreground">
          {t("by", { alias: post.authorAlias })}
        </p>
      </header>

      <PlayerControls player={player} />
      <SentenceText player={player} className="max-w-[65ch]" />

      <div className="flex">
        <ReportButton target={{ postId: post.id }} next={next} />
      </div>

      <section
        aria-labelledby="replies-title"
        className="space-y-4 border-t border-border pt-6"
      >
        <h2 id="replies-title" className="text-2xl font-extrabold">
          {t("repliesTitle")}
        </h2>
        {replies.length === 0 ? (
          <p className="text-lg text-muted-foreground">{t("noReplies")}</p>
        ) : (
          <ul className="space-y-3">
            {replies.map((reply) => (
              <li key={reply.id}>
                <ReplyItem reply={reply} next={next} />
              </li>
            ))}
          </ul>
        )}
        <ReplyForm postId={post.id} next={next} />
      </section>
    </article>
  );
}

export function PostDetail({ id }: { id: string }) {
  const t = useTranslations("community");
  const store = useDataStore();
  const online = useOnline();

  const resource = useCachedResource<CachedPostDetail>({
    key: `post:${id}`,
    fetchLive: () => fetchPostDetail(id),
    readCache: () => store.community.getDetail(id),
    writeCache: (detail) => store.community.putDetail(detail),
  });

  return (
    <div className="space-y-5">
      <BackLink />
      {resource.notConfigured ? (
        <p className="text-lg font-semibold">{t("notConfigured")}</p>
      ) : resource.loading ? (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-10 w-3/4 rounded-2xl" />
          <Skeleton className="h-40 rounded-3xl" />
        </div>
      ) : resource.failed ? (
        <div role="alert" className="space-y-4">
          <p className="text-lg font-semibold">{t("error")}</p>
          <Button
            variant="pressable"
            size="xl"
            className="h-14 text-lg"
            onClick={resource.reload}
          >
            {t("retry")}
          </Button>
        </div>
      ) : !resource.data ? (
        <p className="text-lg font-semibold">{t("notFound")}</p>
      ) : (
        <>
          {resource.offline || !online ? (
            <p
              role="status"
              className="rounded-2xl bg-muted px-4 py-3 text-base font-semibold"
            >
              {t("offlineCached")}
            </p>
          ) : null}
          <Detail detail={resource.data} />
        </>
      )}
    </div>
  );
}
