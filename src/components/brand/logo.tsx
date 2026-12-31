import Image from "next/image";

import { cn } from "@/lib/utils";

const HEIGHT = { sm: "h-8", md: "h-10", lg: "h-14" } as const;

/** Official wordmark: the dark-ink version on light, the cream version on dark. */
export function Logo({
  className,
  size = "md",
}: {
  className?: string;
  size?: keyof typeof HEIGHT;
}) {
  const h = HEIGHT[size];
  return (
    <span
      role="img"
      aria-label="Lantun"
      className={cn("inline-flex shrink-0", className)}
    >
      <Image
        src="/official/lantun-logo.svg"
        alt=""
        width={470}
        height={120}
        unoptimized
        priority
        className={cn(h, "w-auto dark:hidden")}
      />
      <Image
        src="/official/lantun-logo-dark.svg"
        alt=""
        width={470}
        height={120}
        unoptimized
        priority
        className={cn(h, "hidden w-auto dark:block")}
      />
    </span>
  );
}
