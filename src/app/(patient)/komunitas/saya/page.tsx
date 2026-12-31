import { getTranslations } from "next-intl/server";

import { MyPosts } from "@/features/community";

export default async function KomunitasMinePage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("mine")}</h1>
      <MyPosts />
    </section>
  );
}
