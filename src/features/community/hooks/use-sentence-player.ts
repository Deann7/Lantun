"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useTts } from "@/core/tts";

import { splitSentences } from "../lib/sentences";

export type PlayerRate = 0.75 | 1;
export type PlayerStatus = "idle" | "playing" | "paused" | "done";

export interface SentencePlayer {
  sentences: string[];
  status: PlayerStatus;
  /** Index of the sentence being read, or the one to resume from; -1 when idle. */
  current: number;
  rate: PlayerRate;
  repeat: boolean;
  supported: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  stop: () => void;
  setRate: (rate: PlayerRate) => void;
  setRepeat: (repeat: boolean) => void;
}

const BASE_RATE = 0.8;

/** Only one player may speak at a time; a new one silences the previous. */
let activeHalt: (() => void) | null = null;

/** Reads text sentence by sentence. Pause cancels speech and resumes from that sentence. */
export function useSentencePlayer({ text }: { text: string }): SentencePlayer {
  const tts = useTts();
  const sentences = useMemo(() => splitSentences(text), [text]);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [current, setCurrent] = useState(-1);
  const [rate, setRate] = useState<PlayerRate>(1);
  const [repeat, setRepeat] = useState(false);
  const [speechFailed, setSpeechFailed] = useState(false);

  const runRef = useRef(0);
  const rateRef = useRef(rate);
  const repeatRef = useRef(repeat);
  useEffect(() => {
    rateRef.current = rate;
    repeatRef.current = repeat;
  });

  const supported = !speechFailed && tts.isSupported();

  const halt = useCallback(() => {
    runRef.current += 1;
    setStatus("idle");
    setCurrent(-1);
  }, []);

  useEffect(
    () => () => {
      runRef.current += 1;
      if (activeHalt === halt) {
        activeHalt = null;
        tts.cancel();
      }
    },
    [halt, tts],
  );

  const run = useCallback(
    async (from: number) => {
      if (activeHalt && activeHalt !== halt) activeHalt();
      activeHalt = halt;
      const id = ++runRef.current;
      setStatus("playing");
      let index = from;
      try {
        for (;;) {
          while (index < sentences.length) {
            setCurrent(index);
            await tts.speak(sentences[index] ?? "", {
              rate: BASE_RATE * rateRef.current,
            });
            if (id !== runRef.current) return;
            index += 1;
          }
          if (!repeatRef.current) break;
          index = 0;
        }
        setStatus("done");
        setCurrent(-1);
      } catch {
        if (id === runRef.current) {
          setSpeechFailed(true);
          setStatus("idle");
          setCurrent(-1);
        }
      }
    },
    [halt, sentences, tts],
  );

  const play = useCallback(() => {
    if (sentences.length === 0) return;
    void run(status === "paused" && current >= 0 ? current : 0);
  }, [current, run, sentences.length, status]);

  const pause = useCallback(() => {
    runRef.current += 1;
    tts.cancel();
    setStatus("paused");
  }, [tts]);

  const stop = useCallback(() => {
    tts.cancel();
    halt();
  }, [halt, tts]);

  const toggle = useCallback(() => {
    if (status === "playing") pause();
    else play();
  }, [pause, play, status]);

  return {
    sentences,
    status,
    current,
    rate,
    repeat,
    supported,
    play,
    pause,
    toggle,
    stop,
    setRate,
    setRepeat,
  };
}
