"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";

export function LoginPrompt({
  message,
  next,
  loginLabel,
  showReadLink = false,
}: {
  message: string;
  next: string;
  loginLabel?: string;
  showReadLink?: boolean;
}) {
  const t = useTranslations("community");

  return (
    <div className="space-y-4 rounded-3xl border border-border bg-card p-5">
      <p className="text-lg leading-relaxed">{message}</p>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className={buttonVariants({
            variant: "pressable",
            size: "xl",
            className: "h-14 text-lg",
          })}
        >
          {loginLabel ?? t("login")}
        </Link>
        {showReadLink ? (
          <Link
            href="/komunitas"
            className={buttonVariants({
              variant: "outline",
              size: "xl",
              className: "h-14 text-lg",
            })}
          >
            {t("readInstead")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
