"use client";

import { BadgeCheck, Info } from "lucide-react";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { CachedPost } from "@/core/data";

type BadgePost = Pick<CachedPost, "section" | "isSample" | "isVerifiedProfessional">;

export function PostBadges({ post }: { post: BadgePost }) {
  const t = useTranslations("community");
  const familyNotice = post.section === "ilmu" && !post.isVerifiedProfessional;

  if (!post.isSample && !post.isVerifiedProfessional && !familyNotice) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {post.isSample ? (
        <Badge variant="outline" className="h-7 px-3 text-sm font-bold">
          {t("sample")}
        </Badge>
      ) : null}
      {post.isVerifiedProfessional ? (
        <Badge className="h-7 gap-1.5 bg-secondary px-3 text-sm font-bold text-secondary-foreground">
          <BadgeCheck aria-hidden className="size-4" />
          {t("professionalBadge")}
        </Badge>
      ) : null}
      {familyNotice ? (
        <Badge
          variant="outline"
          className="h-auto min-h-7 gap-1.5 px-3 py-1 text-sm font-bold whitespace-normal"
        >
          <Info aria-hidden className="size-4 shrink-0" />
          {t("familyNotice")}
        </Badge>
      ) : null}
    </div>
  );
}
