"use client";

import { LayoutGrid, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { Collapsible } from "@/components/common/collapsible";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { useCachedResource } from "../hooks/use-cached-resource";
import { useOnline } from "../hooks/use-online";
import { fetchLibrary, readLibraryCache, writeLibraryCache } from "../lib/content-gateway";
import { CONTENT_TYPES, filterContent, type LibraryFilter } from "../lib/library";
import { ContentCard } from "./content-card";

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "tap-target rounded-full border-2 px-4 text-base font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring",
        active
          ? "border-primary-pressed bg-primary text-primary-foreground"
          : "border-input bg-card hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

const ALL: LibraryFilter = { type: "semua", category: "semua", query: "" };

export function LibraryScreen() {
  const t = useTranslations("library");
  const online = useOnline();
  const [filter, setFilter] = useState<LibraryFilter>(ALL);

  const resource = useCachedResource({
    key: "library",
    fetchLive: fetchLibrary,
    readCache: readLibraryCache,
    writeCache: writeLibraryCache,
  });
  const data = resource.data;

  const labelBySlug = useMemo(
    () => new Map((data?.categories ?? []).map((c) => [c.slug, c.label])),
    [data],
  );
  const results = useMemo(
    () => (data ? filterContent(data.items, filter, data.categories) : []),
    [data, filter],
  );
  const unfiltered =
    filter.type === "semua" && filter.category === "semua" && filter.query.trim() === "";
  const featured = unfiltered ? results[0] : undefined;
  const rest = unfiltered ? results.slice(1) : results;

  if (resource.notConfigured) {
    return <p className="text-lg font-semibold">{t("notConfigured")}</p>;
  }
  if (resource.loading) {
    return (
      <div role="status" aria-label={t("loading")} className="space-y-4">
        <Skeleton className="h-14 rounded-2xl" />
        <Skeleton className="h-48 rounded-3xl" />
      </div>
    );
  }
  if (resource.failed || !data) {
    return (
      <div role="alert" className="space-y-4">
        <p className="text-lg font-semibold">{t("error")}</p>
        <Button variant="pressable" size="xl" className="h-14 text-lg" onClick={resource.reload}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const activeCategory =
    filter.category === "semua" ? t("allCategories") : (labelBySlug.get(filter.category) ?? "");

  return (
    <div className="space-y-5">
      {resource.offline || !online ? (
        <p role="status" className="rounded-2xl bg-muted px-4 py-3 text-base font-semibold">
          {t("offlineCached")}
        </p>
      ) : null}

      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">{t("search")}</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={filter.query}
            onChange={(event) => setFilter({ ...filter, query: event.target.value })}
            placeholder={t("searchPlaceholder")}
            className="h-14 w-full rounded-2xl border-2 border-input bg-card pr-4 pl-12 text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring"
          />
        </label>

        <div role="radiogroup" aria-label={t("filterType")} className="flex flex-wrap gap-2">
          <Chip active={filter.type === "semua"} onClick={() => setFilter({ ...filter, type: "semua" })}>
            {t("type.semua")}
          </Chip>
          {CONTENT_TYPES.map((type) => (
            <Chip key={type} active={filter.type === type} onClick={() => setFilter({ ...filter, type })}>
              {t(`type.${type}`)}
            </Chip>
          ))}
        </div>

        <Collapsible
          label={t("filterCategory")}
          summary={activeCategory}
          icon={<LayoutGrid className="size-5" />}
        >
          <div role="radiogroup" aria-label={t("filterCategory")} className="flex flex-wrap gap-2">
            <Chip
              active={filter.category === "semua"}
              onClick={() => setFilter({ ...filter, category: "semua" })}
            >
              {t("allCategories")}
            </Chip>
            {data.categories.map((category) => (
              <Chip
                key={category.slug}
                active={filter.category === category.slug}
                onClick={() => setFilter({ ...filter, category: category.slug })}
              >
                {category.label}
              </Chip>
            ))}
          </div>
        </Collapsible>
      </div>

      {results.length === 0 ? (
        <div role="status" className="space-y-3 rounded-3xl bg-muted p-6 text-center">
          <p className="text-lg font-bold">{t("empty")}</p>
          <Button variant="outline" size="xl" className="text-base" onClick={() => setFilter(ALL)}>
            {t("reset")}
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {t("resultCount", { count: results.length })}
          </p>
          {featured ? (
            <ContentCard
              item={featured}
              categoryLabel={labelBySlug.get(featured.categorySlug) ?? featured.categorySlug}
              featured
            />
          ) : null}
          <ul className="grid gap-4 sm:grid-cols-2">
            {rest.map((item) => (
              <li key={item.id}>
                <ContentCard
                  item={item}
                  categoryLabel={labelBySlug.get(item.categorySlug) ?? item.categorySlug}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
