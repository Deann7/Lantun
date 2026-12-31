"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

/** Lets the patient or caregiver hear the recording before it is kept. */
export function RecordingPreview({ recording }: { recording: Blob | null }) {
  const t = useTranslations("training");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const [playing, setPlaying] = useState(false);

  // The audio is created on demand, so an unused preview never holds an object URL.
  useEffect(
    () => () => {
      audioRef.current?.pause();
      audioRef.current = null;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    },
    [recording],
  );

  if (!recording) {
    return <p className="text-muted-foreground">{t("noRecording")}</p>;
  }

  const toggle = () => {
    if (!audioRef.current) {
      urlRef.current = URL.createObjectURL(recording);
      const audio = new Audio(urlRef.current);
      audio.onplay = () => setPlaying(true);
      audio.onpause = () => setPlaying(false);
      audio.onended = () => setPlaying(false);
      audioRef.current = audio;
    }
    const audio = audioRef.current;
    if (audio.paused) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  };

  return (
    <div className="space-y-2">
      <p className="font-bold">{t("recorded")}</p>
      <Button
        variant="outline"
        size="xl"
        className="w-full"
        onClick={toggle}
        aria-pressed={playing}
      >
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        {playing ? t("pauseRecording") : t("listenRecording")}
      </Button>
    </div>
  );
}
