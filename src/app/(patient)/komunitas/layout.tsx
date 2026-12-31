import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

export default async function KomunitasLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("community");

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      {children}
      <p
        role="note"
        className="rounded-2xl bg-muted px-4 py-3 text-base font-semibold text-foreground"
      >
        {t("disclaimer")}
      </p>
    </div>
  );
}
