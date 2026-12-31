import { getTranslations } from "next-intl/server";

import { CommunityScreen } from "@/features/community";

export default async function KomunitasPage() {
  const t = await getTranslations();

  return (
    <section className="space-y-4">
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("pages.community")}</h1>
        <p className="text-lg text-muted-foreground">{t("community.intro")}</p>
      </header>
      <CommunityScreen />
    </section>
  );
}
