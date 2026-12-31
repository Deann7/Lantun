import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { LoginForm } from "@/features/auth";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTranslations("auth");
  const { next } = await searchParams;

  return (
    <section className="space-y-5 text-[1.125rem]">
      <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground">{t("intro")}</p>
      <LoginForm next={typeof next === "string" ? next : undefined} />
      <Link
        href="/home"
        className="inline-flex min-h-14 items-center font-bold underline underline-offset-4"
      >
        {t("backHome")}
      </Link>
    </section>
  );
}
