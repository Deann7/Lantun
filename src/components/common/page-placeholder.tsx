import { getTranslations } from "next-intl/server";

import type { Messages } from "@/i18n/types";

export async function PagePlaceholder({
  titleKey,
  detail,
}: {
  titleKey: keyof Messages["pages"];
  detail?: string;
}) {
  const t = await getTranslations();

  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-extrabold tracking-tight text-balance">
        {t(`pages.${titleKey}`)}
      </h1>
      {detail ? (
        <p className="text-base break-all text-muted-foreground">{detail}</p>
      ) : null}
      <p className="text-lg text-muted-foreground">{t("common.comingSoon")}</p>
    </section>
  );
}
