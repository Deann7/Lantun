"use client";

import { type ReactNode, useCallback, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

const STORAGE_KEY = "lantun-nav-collapsed";
const EVENT = "lantun-nav-collapsed-change";

function subscribe(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

const read = () => localStorage.getItem(STORAGE_KEY) === "1";

/** Whether the side navigation is shown as icons only; remembered on this device. */
export function useNavCollapsed(): [boolean, (collapsed: boolean) => void] {
  // The server always renders the expanded rail, so the first client render matches it.
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const set = useCallback((next: boolean) => {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [collapsed, set];
}

/** The page grid: its first column follows the width of the side navigation. */
export function NavGrid({ children }: { children: ReactNode }) {
  const [collapsed] = useNavCollapsed();
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl flex-1 lg:grid lg:gap-12 lg:px-8 motion-safe:transition-[grid-template-columns] motion-safe:duration-200",
        collapsed ? "lg:grid-cols-[5rem_minmax(0,1fr)]" : "lg:grid-cols-[14rem_minmax(0,1fr)]",
      )}
    >
      {children}
    </div>
  );
}
