"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useArticulationStore } from "../lib/articulation-store";

const SPEEDS = [1, 0.75, 0.5] as const;

/**
 * Shows a reviewed demonstration of how the phrase is articulated. Only prerecorded media is
 * shown: nothing is drawn or animated when no demonstration has been published for the phrase.
 */
export function ArticulationPanel({ phraseId }: { phraseId: string }) {
  const t = useTranslations("training");
  const media = useArticulationStore((s) => s.media[phraseId]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [speed, setSpeed] = useState<number>(1);

  if (!media) return null;

  const changeSpeed = (next: number) => {
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };
  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => undefined);
  };

  return (
    <section
      aria-label={t("mouthGuide")}
      className="space-y-3 rounded-3xl border-2 border-border bg-card p-4 text-left"
    >
      <h2 className="text-lg font-extrabold">{t("mouthGuide")}</h2>
      {media.type === "video" ? (
        <>
          <video
            ref={videoRef}
            src={media.url}
            controls
            playsInline
            muted
            loop
            preload="metadata"
            aria-label={media.alt}
            className="w-full rounded-2xl bg-muted"
          />
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={t("mouthSpeed")}
          >
            {SPEEDS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={speed === value}
                onClick={() => changeSpeed(value)}
                className={cn(
                  "tap-target rounded-2xl border-2 px-4 text-base font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring",
                  speed === value
                    ? "border-primary-pressed bg-primary text-primary-foreground"
                    : "border-input bg-card hover:bg-muted",
                )}
              >
                {value}×
              </button>
            ))}
            <Button variant="outline" size="xl" onClick={replay} className="text-base">
              <RotateCcw aria-hidden="true" />
              {t("mouthReplay")}
            </Button>
          </div>
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={media.url}
          alt={media.alt}
          loading="lazy"
          className="w-full rounded-2xl bg-muted"
        />
      )}
      {media.caption ? <p className="text-base">{media.caption}</p> : null}
    </section>
  );
}
