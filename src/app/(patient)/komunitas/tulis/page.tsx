import { getTranslations } from "next-intl/server";

import { WriteForm } from "@/features/community";

export default async function KomunitasWritePage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("write")}</h1>
      <WriteForm />
    </section>
  );
}
