import { getTranslations } from "next-intl/server";

import { ModerationQueue } from "@/features/community";

export default async function ModerationPage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{t("moderation")}</h1>
      <ModerationQueue />
    </section>
  );
}
