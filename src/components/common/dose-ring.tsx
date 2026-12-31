import { cn } from "@/lib/utils";

/** Circular progress for the weekly dose. The number is also written out for screen readers. */
export function DoseRing({
  value,
  label,
  className,
}: {
  /** 0..1 */
  value: number;
  label: string;
  className?: string;
}) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(Math.max(value, 0), 1);

  return (
    <svg
      viewBox="0 0 80 80"
      role="img"
      aria-label={label}
      className={cn("size-20 shrink-0 -rotate-90", className)}
    >
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        strokeWidth="9"
        className="stroke-foreground/15"
      />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped)}
        className="stroke-primary-pressed transition-[stroke-dashoffset] duration-700"
      />
    </svg>
  );
}
