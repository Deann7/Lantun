"use client";

import { ChartNoAxesColumn, House, MessageSquareText, Users } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const items = [
  { href: "/home", key: "home", Icon: House },
  { href: "/board", key: "board", Icon: MessageSquareText },
  { href: "/komunitas", key: "community", Icon: Users },
  { href: "/progress", key: "progress", Icon: ChartNoAxesColumn },
] as const;

/** Floating bar on phones and tablets, a left rail on laptops. */
export function PatientBottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const inSession = pathname.startsWith("/train/") || pathname.startsWith("/rhythm/");

  return (
    <nav
      aria-label={t("main")}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] print:hidden",
        "lg:sticky lg:inset-x-auto lg:top-28 lg:bottom-auto lg:col-start-1 lg:row-start-1 lg:self-start lg:px-0 lg:pb-0",
        inSession && "max-lg:hidden",
      )}
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 rounded-[1.75rem] border border-border bg-card/95 p-1.5 shadow-[0_6px_0_0_var(--border)] backdrop-blur lg:max-w-none lg:grid-cols-1 lg:gap-1 lg:p-2">
        {items.map(({ href, key, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-3xl px-1 py-2 text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring",
                  "lg:flex-row lg:justify-start lg:gap-3 lg:px-5 lg:text-base",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground lg:hover:bg-muted",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-3xl bg-primary"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                ) : null}
                <Icon className="relative size-6" aria-hidden="true" />
                <span className="relative max-w-full truncate">{t(key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
