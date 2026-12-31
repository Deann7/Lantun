"use client";

import { useTranslations } from "next-intl";

import { Kiki } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type CachedPost, useDataStore } from "@/core/data";

import { useCachedResource } from "../hooks/use-cached-resource";
import { useOnline } from "../hooks/use-online";
import { fetchFeed } from "../lib/gateway";
import type { Section } from "../lib/validation";
import { PostCard } from "./post-card";

export function FeedList({ section }: { section: Section }) {
  const t = useTranslations("community");
  const store = useDataStore();
  const online = useOnline();

  const feed = useCachedResource<CachedPost[]>({
    key: `feed:${section}`,
    fetchLive: () => fetchFeed(section),
    readCache: async () => {
      const rows = await store.community.listFeed(section);
      return rows.length > 0 ? rows : undefined;
    },
    writeCache: (posts) => store.community.replaceFeed(section, posts),
  });

  if (feed.notConfigured) {
    return <Notice>{t("notConfigured")}</Notice>;
  }

  if (feed.loading) {
    return (
      <div role="status" aria-label={t("loading")} className="space-y-4">
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-44 rounded-3xl" />
      </div>
    );
  }

  if (feed.failed) {
    return (
      <div
        role="alert"
        className="space-y-4 rounded-3xl border border-border bg-card p-5"
      >
        <p className="text-lg font-semibold">{online ? t("error") : t("offlineEmpty")}</p>
        <Button
          variant="pressable"
          size="xl"
          className="h-14 text-lg"
          onClick={feed.reload}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  const posts = feed.data ?? [];

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card p-8 text-center">
        <Kiki pose="idle" className="size-28" />
        <p className="text-lg font-semibold text-balance">{t("empty")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feed.offline || !online ? (
        <p
          role="status"
          className="rounded-2xl bg-muted px-4 py-3 text-base font-semibold"
        >
          {t("offlineCached")}
        </p>
      ) : null}
      <ul className="space-y-4">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-3xl border border-border bg-card p-5 text-lg font-semibold">
      {children}
    </p>
  );
}
