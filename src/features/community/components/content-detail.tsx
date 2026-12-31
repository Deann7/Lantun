"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { useCachedResource } from "../hooks/use-cached-resource";
import { useOnline } from "../hooks/use-online";
import { type SentencePlayer, useSentencePlayer } from "../hooks/use-sentence-player";
import { fetchLibrary, readLibraryCache, writeLibraryCache } from "../lib/content-gateway";
import {
  type ContentItem,
  isReviewed,
  type LibraryData,
  readingMinutes,
  splitParagraphs,
  videoEmbedUrl,
} from "../lib/library";
import { splitSentences } from "../lib/sentences";
import { ContentCard } from "./content-card";
import { PlayerControls } from "./player-controls";

function BackLink() {
  const t = useTranslations("library");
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

/** Paragraphs with the sentence being read highlighted; the title is read first. */
function ArticleBody({
  title,
  paragraphs,
  player,
}: {
  title: string;
  paragraphs: readonly string[];
  player: Pick<SentencePlayer, "current" | "status">;
}) {
  const offsets = useMemo(() => {
    const parts = paragraphs.map((paragraph) => splitSentences(paragraph));
    const base = splitSentences(title).length;
    return parts.map((sentences, index) => ({
      sentences,
      start: base + parts.slice(0, index).reduce((count, s) => count + s.length, 0),
    }));
  }, [title, paragraphs]);

  return (
    <div className="max-w-[65ch] space-y-5">
      {offsets.map(({ sentences, start }, index) => (
        <p key={index} className="text-xl leading-relaxed">
          {sentences.map((sentence, i) => {
            const active =
              start + i === player.current &&
              player.status !== "idle" &&
              player.status !== "done";
            return (
              <span
                key={i}
                data-active={active ? "true" : undefined}
                className={cn(
                  "rounded-md [box-decoration-break:clone] px-1 py-0.5 motion-safe:transition-colors",
                  active && "bg-primary/35 text-foreground",
                )}
              >
                {sentence}{" "}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

function Video({ item }: { item: ContentItem }) {
  const t = useTranslations("library");
  if (!item.videoUrl) return null;
  const embed = videoEmbedUrl(item.videoUrl, item.videoProvider);

  return (
    <div className="space-y-3">
      {embed ? (
        <div className="aspect-video overflow-hidden rounded-3xl bg-muted">
          <iframe
            src={embed}
            title={item.title}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            className="size-full"
          />
        </div>
      ) : item.videoProvider === "file" ? (
        <video
          src={item.videoUrl}
          controls
          playsInline
          preload="metadata"
          className="w-full rounded-3xl bg-muted"
        />
      ) : null}
      <a
        href={item.videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "outline", size: "xl" }), "text-base")}
      >
        <ExternalLink aria-hidden="true" />
        {t("openVideo")}
      </a>
      {item.transcript ? (
        <details className="rounded-2xl bg-muted p-4">
          <summary className="min-h-11 cursor-pointer py-2 text-lg font-bold">
            {t("transcript")}
          </summary>
          <div className="mt-2 space-y-3 text-lg">
            {splitParagraphs(item.transcript).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function Article({
  item,
  library,
}: {
  item: ContentItem;
  library: LibraryData;
}) {
  const t = useTranslations("library");
  const format = useFormatter();
  const paragraphs = useMemo(() => splitParagraphs(item.body), [item.body]);
  const player = useSentencePlayer({ text: [item.title, ...paragraphs].join("\n") });
  const categoryLabel =
    library.categories.find((c) => c.slug === item.categorySlug)?.label ?? item.categorySlug;
  const related = library.items
    .filter((other) => other.id !== item.id && other.categorySlug === item.categorySlug)
    .slice(0, 2);

  return (
    <article className="space-y-6">
      {item.coverImageUrl ? (
        <figure className="space-y-2">
          <div className="aspect-video overflow-hidden rounded-3xl bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.coverImageUrl}
              alt={item.coverImageAlt ?? ""}
              decoding="async"
              className="size-full object-cover"
            />
          </div>
          {item.imageCredit ? (
            <figcaption className="text-sm text-muted-foreground">{item.imageCredit}</figcaption>
          ) : null}
        </figure>
      ) : null}

      <header className="space-y-3">
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
          <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground">
            {t(`type.${item.type}`)}
          </span>
          <span className="text-muted-foreground">{categoryLabel}</span>
        </p>
        <h1 className="text-3xl leading-tight font-extrabold text-balance">{item.title}</h1>
        <p className="text-base font-semibold text-muted-foreground">
          {[
            item.authorName ? t("by", { name: item.authorName }) : null,
            item.publishedAt
              ? format.dateTime(new Date(item.publishedAt), { dateStyle: "long" })
              : null,
            item.type === "video" ? null : t("readingTime", { min: readingMinutes(item.body) }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {isReviewed(item) ? null : (
          <p role="note" className="rounded-2xl bg-secondary px-4 py-3 text-base font-bold text-secondary-foreground">
            {t("unreviewed")}
          </p>
        )}
      </header>

      <Video item={item} />

      {paragraphs.length > 0 ? (
        <>
          <PlayerControls player={player} />
          <ArticleBody title={item.title} paragraphs={paragraphs} player={player} />
        </>
      ) : null}

      {item.sourceUrl ? (
        <div className="space-y-2 rounded-2xl border-2 border-border p-4">
          <p className="font-bold">
            {t("source")}: {item.sourceName}
          </p>
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "xl" }), "text-base")}
          >
            <ExternalLink aria-hidden="true" />
            {t("openSource")}
          </a>
          <p className="text-sm text-muted-foreground">{t("externalNote")}</p>
        </div>
      ) : null}

      {related.length > 0 ? (
        <section aria-labelledby="related-title" className="space-y-3 border-t border-border pt-6">
          <h2 id="related-title" className="text-2xl font-extrabold">
            {t("related")}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {related.map((other) => (
              <li key={other.id}>
                <ContentCard item={other} categoryLabel={categoryLabel} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

export function ContentDetail({ slug }: { slug: string }) {
  const t = useTranslations("library");
  const online = useOnline();

  const resource = useCachedResource<{ item: ContentItem; library: LibraryData } | null>({
    key: `library:${slug}`,
    fetchLive: async () => {
      const library = await fetchLibrary();
      await writeLibraryCache(library);
      const item = library.items.find((i) => i.slug === slug);
      return item ? { item, library } : null;
    },
    readCache: async () => {
      const library = await readLibraryCache();
      const item = library?.items.find((i) => i.slug === slug);
      return library && item ? { item, library } : undefined;
    },
    writeCache: async () => undefined,
  });

  return (
    <div className="space-y-5">
      <BackLink />
      {resource.notConfigured ? (
        <p className="text-lg font-semibold">{t("notConfigured")}</p>
      ) : resource.loading ? (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="aspect-video rounded-3xl" />
          <Skeleton className="h-10 w-3/4 rounded-2xl" />
        </div>
      ) : resource.failed ? (
        <p role="alert" className="text-lg font-semibold">
          {t("error")}
        </p>
      ) : !resource.data ? (
        <p className="text-lg font-semibold">{t("notFound")}</p>
      ) : (
        <>
          {resource.offline || !online ? (
            <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-base font-semibold">
              {t("offlineCached")}
            </p>
          ) : null}
          <Article item={resource.data.item} library={resource.data.library} />
        </>
      )}
    </div>
  );
}
