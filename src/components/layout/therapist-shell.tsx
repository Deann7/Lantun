import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand";
import { signOutAction } from "@/features/therapist/actions";

export async function TherapistShell({ children }: { children: ReactNode }) {
  const t = await getTranslations("nav");
  const tt = await getTranslations("therapist");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <Link
            href="/therapist"
            aria-label="Lantun"
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Logo size="sm" />
          </Link>
          <nav aria-label={t("main")} className="flex items-center gap-1">
            <Link
              href="/therapist"
              className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              {t("therapist")}
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
              >
                {tt("signOut")}
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
