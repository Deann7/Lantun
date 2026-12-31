"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

export function TapButton({
  hand,
  onTap,
  disabled,
}: {
  hand: "left" | "right";
  onTap: () => void;
  disabled?: boolean;
}) {
  const t = useTranslations("training");

  return (
    <div className={cn("flex", hand === "left" ? "justify-start" : "justify-end")}>
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          onTap();
        }}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            onTap();
          }
        }}
        className="flex h-32 w-[62%] pressable touch-manipulation flex-col items-center justify-center rounded-3xl bg-primary text-2xl font-extrabold text-primary-foreground select-none disabled:opacity-40"
      >
        {t("tap")}
        <span className="text-base font-semibold">{t("tapHint")}</span>
      </button>
    </div>
  );
}
