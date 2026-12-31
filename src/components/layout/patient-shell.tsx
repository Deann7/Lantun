import { Settings } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand";
import { RestReminder } from "@/features/settings";

import { NavGrid } from "./nav-collapse";
import { PatientBottomNav } from "./patient-bottom-nav";
import { SafetyButton } from "./safety";

export async function PatientShell({
  children,
  kiki,
}: {
  children: ReactNode;
  kiki?: ReactNode;
}) {
  const t = await getTranslations();

  return (
    <div className="flex min-h-dvh flex-col text-[1.125rem]">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur print:hidden">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-2 px-4 lg:h-24 lg:gap-3 lg:px-8">
          <Link
            href="/home"
            aria-label={t("common.appName")}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Logo />
          </Link>
          <div className="flex min-w-0 flex-1 justify-center">{kiki}</div>
          <Link
            href="/settings"
            aria-label={t("pages.settings")}
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Settings className="size-6" aria-hidden="true" />
          </Link>
          <SafetyButton />
        </div>
      </header>

      <NavGrid>
        <main className="mx-auto w-full max-w-2xl min-w-0 px-4 pt-2 pb-32 lg:col-start-2 lg:row-start-1 lg:max-w-none lg:px-0 lg:pb-16">
          {children}
        </main>
        <PatientBottomNav />
      </NavGrid>
      <RestReminder />
    </div>
  );
}
