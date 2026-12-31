"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import type { SentencePlayer } from "../hooks/use-sentence-player";

/** Body text with the sentence being read highlighted. Motion-free when the user prefers it. */
export function SentenceText({
  player,
  className,
}: {
  player: Pick<SentencePlayer, "sentences" | "current" | "status">;
  className?: string;
}) {
  const activeRef = useRef<HTMLSpanElement | null>(null);
  const { current, status } = player;

  useEffect(() => {
    if (status !== "playing" || current < 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeRef.current?.scrollIntoView?.({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [current, status]);

  return (
    <p className={cn("text-xl leading-relaxed", className)}>
      {player.sentences.map((sentence, index) => {
        const active = index === current && status !== "idle" && status !== "done";
        return (
          <span
            key={index}
            ref={active ? activeRef : undefined}
            data-active={active ? "true" : undefined}
            className={cn(
              "rounded-md [box-decoration-break:clone] px-1 py-0.5 motion-safe:transition-colors",
              active && "bg-primary/35 text-foreground",
            )}
          >
            {sentence}{" "}
          </span>
        );
      })}
    </p>
  );
}
