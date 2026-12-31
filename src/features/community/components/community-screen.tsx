"use client";

import { PenLine, UserRound } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { SECTIONS } from "../lib/validation";
import { FeedList } from "./feed-list";
import { LibraryScreen } from "./library-screen";

const TAB_KEYS = { cerita: "tabCerita", ilmu: "tabIlmu" } as const;
const HINT_KEYS = { cerita: "tabCeritaHint", ilmu: "tabIlmuHint" } as const;

const TAB_CLASS =
  "h-14 tap-target rounded-xl px-3 text-base font-bold whitespace-normal text-foreground sm:text-lg dark:text-foreground";

export function CommunityScreen() {
  const t = useTranslations("community");

  return (
    <div className="space-y-5">
      <Tabs defaultValue="pustaka" className="gap-5">
        <TabsList
          activateOnFocus
          aria-label={t("tabsLabel")}
          className="h-auto w-full gap-1.5 rounded-2xl p-1.5"
        >
          <TabsTrigger value="pustaka" className={TAB_CLASS}>
            {t("tabPustaka")}
          </TabsTrigger>
          {SECTIONS.map((section) => (
            <TabsTrigger key={section} value={section} className={TAB_CLASS}>
              {t(TAB_KEYS[section])}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="pustaka" className="space-y-4 text-base">
          <p className="text-lg text-muted-foreground">{t("tabPustakaHint")}</p>
          <LibraryScreen />
        </TabsContent>

        {SECTIONS.map((section) => (
          <TabsContent key={section} value={section} className="space-y-4 text-base">
            <div className="flex flex-wrap gap-3">
              <Link
                href="/komunitas/tulis"
                className={buttonVariants({
                  variant: "outline",
                  size: "xl",
                  className: "h-14 text-lg",
                })}
              >
                <PenLine aria-hidden />
                {t("write")}
              </Link>
              <Link
                href="/komunitas/saya"
                className={buttonVariants({
                  variant: "ghost",
                  size: "xl",
                  className: "h-14 text-lg",
                })}
              >
                <UserRound aria-hidden />
                {t("mine")}
              </Link>
            </div>
            <p className="text-lg text-muted-foreground">{t(HINT_KEYS[section])}</p>
            <FeedList section={section} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
