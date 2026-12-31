"use client";

import { BookOpen, Lightbulb, ListChecks, Newspaper, PlayCircle } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { type ContentItem, type ContentType, isReviewed, readingMinutes } from "../lib/library";

const TYPE_ICONS = {
  artikel: BookOpen,
  tips: Lightbulb,
  video: PlayCircle,
  panduan: ListChecks,
  sumber: Newspaper,
} as const satisfies Record<ContentType, unknown>;

export function ContentCard({
  item,
  categoryLabel,
  featured = false,
}: {
  item: ContentItem;
  categoryLabel: string;
  featured?: boolean;
}) {
  const t = useTranslations("library");
  const Icon = TYPE_ICONS[item.type];
  const minutes = readingMinutes(`${item.summary} ${item.body}`);

  return (
    <article className="h-full">
      <Link
        href={`/komunitas/baca/${item.slug}`}
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-3xl border-2 border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
          featured && "sm:flex-row",
        )}
      >
        <div
          className={cn(
            "relative aspect-video shrink-0 bg-secondary",
            featured && "sm:aspect-auto sm:w-2/5",
          )}
        >
          {item.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.coverImageUrl}
              alt={item.coverImageAlt ?? ""}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-secondary-foreground">
              <Icon className="size-12" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground">
              {t(`type.${item.type}`)}
            </span>
            <span className="text-muted-foreground">{categoryLabel}</span>
          </p>
          <h3 className="text-xl leading-snug font-extrabold text-balance">{item.title}</h3>
          <p className="text-base text-muted-foreground">{item.summary}</p>
          <p className="mt-auto pt-1 text-sm font-semibold text-muted-foreground">
            {item.type === "video" ? t("watch") : t("readingTime", { min: minutes })}
            {isReviewed(item) ? null : ` · ${t("unreviewedShort")}`}
          </p>
        </div>
      </Link>
    </article>
  );
}
