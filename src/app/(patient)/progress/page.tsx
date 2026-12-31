import { getTranslations } from "next-intl/server";

import { ProgressScreen } from "@/features/progress";

export default async function ProgressPage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("progress")}</h1>
      <ProgressScreen />
    </section>
  );
}
