import { getTranslations } from "next-intl/server";

import { SettingsPanel } from "@/features/settings";
import { LinkPanel } from "@/features/therapist";

export default async function SettingsPage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("settings")}</h1>
      <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-6 lg:space-y-0">
        <SettingsPanel />
        <LinkPanel />
      </div>
    </section>
  );
}
