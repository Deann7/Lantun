import { getTranslations } from "next-intl/server";

import { PatientList } from "@/features/therapist";

export default async function TherapistPage() {
  const t = await getTranslations("therapist");

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{t("home")}</h1>
      <PatientList />
    </section>
  );
}
