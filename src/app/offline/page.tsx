import { getTranslations } from "next-intl/server";

import { Kiki } from "@/components/brand";
import { ReloadButton } from "@/components/common/reload-button";

export default async function OfflinePage() {
  const t = await getTranslations("offline");
  const tc = await getTranslations("common");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <Kiki pose="rest" className="size-28" label={tc("kikiLabel")} />
      <h1 className="text-3xl font-extrabold tracking-tight text-balance">
        {t("title")}
      </h1>
      <p className="text-lg text-muted-foreground">{t("body")}</p>
      <ReloadButton label={t("retry")} />
    </main>
  );
}
