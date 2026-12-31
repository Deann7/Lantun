"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { MediaRecorderRecorder, PitchTracker, unlockAudio } from "@/core/audio";

import { errorMessage, LabError, LabReadout, LabSection } from "./lab-section";
import { t } from "./lab-strings";

const RECORD_MS = 3000;

interface RecordingInfo {
  url: string;
  mimeType: string;
  ext: string;
  sizeKb: number;
  durationMs: number;
  voicedPct: number;
}

export function RecorderSection() {
  const [recording, setRecording] = useState(false);
  const [liveHz, setLiveHz] = useState<number | null>(null);
  const [info, setInfo] = useState<RecordingInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorderRecorder | null>(null);
  const trackerRef = useRef<PitchTracker | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urlRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  const clearTimer = () => {
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimer();
      trackerRef.current?.detach();
      recorderRef.current?.cancel();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const finish = useCallback(async () => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    clearTimer();
    const tracker = trackerRef.current;
    const frames = tracker?.stop() ?? [];
    tracker?.detach();
    trackerRef.current = null;
    recorderRef.current = null;
    try {
      const result = await recorder.stop();
      if (!mountedRef.current) return;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = URL.createObjectURL(result.blob);
      const voiced = frames.filter((f) => f.hz !== null).length;
      setInfo({
        url: urlRef.current,
        mimeType: result.mimeType,
        ext: result.ext,
        sizeKb: Math.round(result.blob.size / 1024),
        durationMs: result.durationMs,
        voicedPct: frames.length ? Math.round((voiced / frames.length) * 100) : 0,
      });
    } catch (e) {
      if (mountedRef.current) setError(`${t.recorder.error}: ${errorMessage(e)}`);
    }
    if (mountedRef.current) {
      setRecording(false);
      setLiveHz(null);
    }
  }, []);

  const start = async () => {
    setError(null);
    try {
      const unlocking = unlockAudio();
      const recorder = new MediaRecorderRecorder();
      await recorder.start();
      recorderRef.current = recorder;
      setRecording(true);

      const ctx = await unlocking;
      const stream = recorder.stream;
      if (stream) {
        const tracker = new PitchTracker(ctx);
        tracker.attach(stream);
        tracker.onFrame((frame) => setLiveHz(frame.hz));
        tracker.start();
        trackerRef.current = tracker;
      }
      timeoutRef.current = setTimeout(finish, RECORD_MS);
    } catch (e) {
      recorderRef.current?.cancel();
      recorderRef.current = null;
      setRecording(false);
      setError(`${t.recorder.error}: ${errorMessage(e)}`);
    }
  };

  return (
    <LabSection title={t.recorder.title}>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        disabled={recording}
        onClick={start}
      >
        {recording ? t.recorder.recording : t.recorder.start}
      </Button>
      <LabReadout
        label={t.recorder.pitch}
        value={
          recording
            ? liveHz === null
              ? t.recorder.unvoiced
              : `${liveHz.toFixed(1)} ${t.hz}`
            : "—"
        }
      />
      {info ? (
        <>
          <LabReadout label={t.recorder.mime} value={info.mimeType} />
          <LabReadout label={t.recorder.ext} value={info.ext} />
          <LabReadout label={t.recorder.size} value={`${info.sizeKb} KB`} />
          <LabReadout label={t.recorder.duration} value={`${info.durationMs} ${t.ms}`} />
          <LabReadout label={t.recorder.voiced} value={`${info.voicedPct}%`} />
          <audio controls src={info.url} className="w-full" />
        </>
      ) : null}
      <LabError message={error} />
    </LabSection>
  );
}
