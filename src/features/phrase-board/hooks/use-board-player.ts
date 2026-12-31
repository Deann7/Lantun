"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useDataStore } from "@/core/data";
import { useTts } from "@/core/tts";

/** Plays a patient's own recording when there is one, otherwise reads the phrase aloud. */
export function useBoardPlayer(attemptIds: readonly string[]) {
  const store = useDataStore();
  const tts = useTts();
  const audios = useRef(new Map<string, HTMLAudioElement>());
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadedIds, setLoadedIds] = useState<ReadonlySet<string>>(new Set());
  const idsKey = attemptIds.join("|");

  useEffect(() => {
    let active = true;
    const map = audios.current;
    const ids = idsKey ? idsKey.split("|") : [];

    void (async () => {
      for (const id of ids) {
        if (map.has(id)) continue;
        const recording = await store.attempts.getRecording(id);
        if (!active || !recording) continue;
        const audio = new Audio(URL.createObjectURL(recording.blob));
        audio.preload = "auto";
        map.set(id, audio);
        setLoadedIds(new Set(map.keys()));
      }
    })();

    return () => {
      active = false;
    };
  }, [store, idsKey]);

  useEffect(() => {
    const map = audios.current;
    return () => {
      map.forEach((audio) => {
        audio.pause();
        URL.revokeObjectURL(audio.src);
      });
      map.clear();
      tts.cancel();
    };
  }, [tts]);

  const play = useCallback(
    (key: string, text: string, attemptId: string | null) => {
      audios.current.forEach((a) => a.pause());
      tts.cancel();
      const audio = attemptId ? audios.current.get(attemptId) : undefined;
      setPlayingKey(key);
      const finish = () => setPlayingKey((current) => (current === key ? null : current));
      const speak = () =>
        void tts
          .speak(text, { rate: 0.8 })
          .catch(() => undefined)
          .then(finish);

      if (audio) {
        audio.currentTime = 0;
        audio.onended = finish;
        audio.play().catch(speak);
      } else {
        speak();
      }
    },
    [tts],
  );

  return {
    play,
    playingKey,
    hasRecording: (id: string | null) => !!id && loadedIds.has(id),
  };
}
