import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Kiki, Logo } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function NotFound() {
  const t = await getTranslations("common");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <Kiki pose="wave" className="size-28" label={t("kikiLabel")} />
      <h1 className="text-3xl font-extrabold tracking-tight text-balance">
        {t("notFoundTitle")}
      </h1>
      <p className="text-lg text-muted-foreground">{t("notFoundBody")}</p>
      <Link
        href="/home"
        className={cn(buttonVariants({ variant: "pressable", size: "xl" }))}
      >
        {t("toHome")}
      </Link>
    </main>
  );
}
