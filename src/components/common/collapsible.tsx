"use client";

import { ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * A button with an icon that opens and closes a panel. It shows its label next to the icon, keeps
 * the state in `aria-expanded`, and eases the panel open unless the person prefers less motion.
 */
export function Collapsible({
  label,
  summary,
  icon,
  defaultOpen = false,
  children,
  className,
}: {
  label: string;
  /** Short text shown next to the label while collapsed, e.g. the current choice. */
  summary?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="tap-target flex w-full items-center gap-3 rounded-2xl border-2 border-input bg-card px-4 py-2 text-left text-base font-bold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        {icon ? <span aria-hidden="true">{icon}</span> : null}
        <span className="min-w-0 flex-1 truncate">
          {label}
          {summary ? (
            <span className="ml-2 font-normal text-muted-foreground">{summary}</span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-5 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      <div
        id={panelId}
        hidden={!open}
        className={cn("pt-3", open && "animate-rise motion-reduce:animate-none")}
      >
        {children}
      </div>
    </div>
  );
}
