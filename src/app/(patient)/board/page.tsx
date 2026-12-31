import { getTranslations } from "next-intl/server";

import { BoardScreen } from "@/features/phrase-board";

export default async function BoardPage() {
  const t = await getTranslations("pages");

  return (
    <section className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("board")}</h1>
      <BoardScreen />
    </section>
  );
}
