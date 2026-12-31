"use client";

import { cn } from "@/lib/utils";

export function ChoiceChip({
  selected,
  onToggle,
  children,
}: {
  selected: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={cn(
        "tap-target rounded-full border-2 px-4 py-2 text-base font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
        selected
          ? "border-primary-pressed bg-primary text-primary-foreground"
          : "border-input bg-card text-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}
