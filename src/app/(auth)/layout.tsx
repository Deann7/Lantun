import type { ReactNode } from "react";

import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center lg:px-8 lg:py-10">
      <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-6 py-10 lg:max-w-2xl lg:rounded-[2rem] lg:border lg:border-border lg:bg-card lg:p-12 lg:shadow-[0_8px_0_0_var(--border)]">
        <Logo />
        {children}
      </main>
    </div>
  );
}
