import { getTranslations } from "next-intl/server";

import { ContentAdmin } from "@/features/community";

export default async function ContentAdminPage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{t("content")}</h1>
      <ContentAdmin />
    </section>
  );
}
