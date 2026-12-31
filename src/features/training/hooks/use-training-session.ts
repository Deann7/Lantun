"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";

import { STOP_SESSION_EVENT } from "@/components/layout/safety";
import { KIKI_SINGING } from "@/content";
import type { LocalAttempt } from "@/core/data";
import { useDataStore } from "@/core/data";
import {
  buildSyllablePlan,
  decideLevel,
  deriveBoardItems,
  type Level,
  type Mood,
  type Phrase,
  type Score,
  sessionMinutes,
  sessionPercent,
  sessionsForLeveling,
  type TrainingMode,
} from "@/core/domain";
import { useTts } from "@/core/tts";
import { useActivityStore, useSettingsStore } from "@/features/settings";

import { evaluatePatientTurn, type TurnEvaluation } from "../lib/evaluate";
import {
  currentTurn,
  type FlowEvent,
  type FlowState,
  guideSettings,
  initialFlow,
  reduceFlow,
  supportForStep,
} from "../lib/flow";
import { saveAttempt } from "../lib/save-attempt";
import { startTurn, type TurnHandle, type TurnOutcome } from "../lib/turn-runner";

export interface TrainingConfig {
  phrases: readonly Phrase[];
  mode: Exclude<TrainingMode, "mixed">;
  level: Level;
  bpm: number;
  songId: string | null;
  phraseId: string | null;
  /** Journey quest this session counts towards, if it was started from the journey. */
  quest?: { id: string; minAttempts: number; day: number } | null;
}

export interface SessionResult {
  pct: number | null;
  phraseCount: number;
  levelBefore: Level;
  levelAfter: Level;
  questCompleted: boolean;
}

interface PendingTurn {
  evaluation: TurnEvaluation;
  recording: TurnOutcome["recording"];
}

export function useTrainingSession(config: TrainingConfig) {
  const { phrases, mode, level, bpm } = config;
  const questId = config.quest?.id ?? null;
  const questMinAttempts = config.quest?.minAttempts ?? 0;
  const questDay = config.quest?.day ?? null;
  const store = useDataStore();
  const tts = useTts();
  const latencyMs = useSettingsStore((s) => s.latencyMs);
  const guideVolume = useSettingsStore((s) => s.guideVolume);

  const [flow, dispatchRaw] = useReducer(
    (state: FlowState, event: FlowEvent) => reduceFlow(state, event, phrases.length),
    undefined,
    initialFlow,
  );
  const [activeSyllable, setActiveSyllable] = useState<number | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [pending, setPending] = useState<PendingTurn | null>(null);
  const [micMissing, setMicMissing] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [result, setResult] = useState<SessionResult | null>(null);

  const handleRef = useRef<TurnHandle | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const startedAtRef = useRef(0);
  const timeUpShownRef = useRef(false);
  const finalizedRef = useRef(false);
  const savingRef = useRef(false);

  const phrase = phrases[Math.min(flow.phraseIndex, phrases.length - 1)];
  const role = currentTurn(flow);
  const plan = useMemo(
    () =>
      phrase
        ? buildSyllablePlan({
            phrase,
            level,
            bpm,
            mode: mode === "rhythm" ? "rhythm" : "karaoke",
          })
        : null,
    [phrase, level, bpm, mode],
  );

  const dispatch = useCallback((event: FlowEvent) => dispatchRaw(event), []);

  const finalize = useCallback(async () => {
    const sessionId = sessionIdRef.current;
    if (!sessionId || finalizedRef.current) return;
    finalizedRef.current = true;

    let before: Level = level;
    let after: Level = level;
    let pct: number | null = null;
    let phraseCount = 0;
    let questCompleted = false;
    try {
      const attempts = await store.attempts.listBySession(sessionId);
      pct = sessionPercent(attempts);
      phraseCount = new Set(attempts.map((a) => a.phraseId)).size;
      await store.sessions.update(sessionId, { endedAt: Date.now(), scorePct: pct });

      if (questId !== null && attempts.length >= questMinAttempts) {
        await store.quests.save({
          questId,
          completedAt: Date.now(),
          sessionId,
          attempts: attempts.length,
          scorePct: pct,
        });
        questCompleted = true;
      }

      const allAttempts = await store.attempts.listAll();
      const profile = await store.profile.get();
      before = profile?.level ?? level;
      after = before;
      if (profile) {
        const counts = new Map<string, number>();
        for (const a of allAttempts) {
          counts.set(a.sessionId, (counts.get(a.sessionId) ?? 0) + 1);
        }
        const finished = (await store.sessions.list()).filter((s) => s.endedAt !== null);
        const decision = decideLevel(
          profile.level,
          sessionsForLeveling(finished, counts),
        );
        if (decision.change) {
          after = decision.level;
          await store.profile.update({ level: after });
          await store.levelHistory.add({
            id: crypto.randomUUID(),
            fromLevel: before,
            toLevel: after,
            reason: decision.change,
            createdAt: Date.now(),
            syncedAt: null,
          });
        }
      }

      await store.board.replaceAll(
        deriveBoardItems(allAttempts, await store.board.list()),
      );
    } catch {
      // Whatever was saved stays; the summary still opens so the session never hangs.
    }

    setResult({
      pct,
      phraseCount,
      levelBefore: before,
      levelAfter: after,
      questCompleted,
    });
  }, [store, level, questId, questMinAttempts]);

  useEffect(() => {
    if (flow.status === "finished" && sessionIdRef.current) void finalize();
  }, [flow.status, finalize]);

  useEffect(() => {
    const onStop = () => {
      handleRef.current?.cancel();
      dispatchRaw({ type: "stop" });
    };
    window.addEventListener(STOP_SESSION_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_SESSION_EVENT, onStop);
      handleRef.current?.cancel();
      tts.cancel();
      if (sessionIdRef.current) void finalize();
    };
  }, [finalize, tts]);

  useEffect(() => {
    if (!mood || timeUpShownRef.current || flow.step !== 1 || flow.status !== "ready")
      return;
    if (flow.phraseIndex === 0) return;
    if (Date.now() - startedAtRef.current >= sessionMinutes(mood) * 60_000) {
      timeUpShownRef.current = true;
      setTimeUp(true);
    }
  }, [mood, flow.step, flow.status, flow.phraseIndex]);

  const begin = useCallback(
    async (chosenMood: Mood) => {
      const id = crypto.randomUUID();
      sessionIdRef.current = id;
      startedAtRef.current = Date.now();
      setMood(chosenMood);
      await store.sessions.create({
        id,
        mode,
        level,
        songId: config.songId,
        phraseId: config.phraseId,
        questId,
        journeyDay: questDay,
        mood: chosenMood,
        startedAt: startedAtRef.current,
        endedAt: null,
        scorePct: null,
        latencyMs,
        updatedAt: startedAtRef.current,
        syncedInsertAt: null,
        syncedAt: null,
      });
    },
    [store, mode, level, config.songId, config.phraseId, questId, questDay, latencyMs],
  );

  const play = useCallback(async () => {
    if (!plan || flow.status !== "ready") return;
    const currentRole = currentTurn(flow);
    dispatchRaw({ type: "play" });
    setActiveSyllable(null);
    setAudioError(false);

    const handle = await startTurn({
      plan,
      mode: mode === "rhythm" ? "rhythm" : "karaoke",
      role: currentRole,
      guide: guideSettings(flow.step, currentRole, level, guideVolume),
      record: currentRole === "patient",
      onSyllable: setActiveSyllable,
      voice: KIKI_SINGING,
    }).catch(() => null);
    if (!handle) {
      setAudioError(true);
      dispatchRaw({ type: "abort-turn" });
      return;
    }
    handleRef.current = handle;

    const outcome = await handle.done;
    setActiveSyllable(null);
    if (!outcome) return;

    if (currentRole === "patient") {
      setMicMissing(outcome.recording === null);
      setPending({
        recording: outcome.recording,
        evaluation: evaluatePatientTurn({
          plan,
          mode: mode === "rhythm" ? "rhythm" : "karaoke",
          level,
          latencyMs,
          tapTimesMs: outcome.tapTimesMs,
          contour: outcome.contour,
        }),
      });
    }
    dispatchRaw({ type: "turn-ended" });
  }, [plan, flow, mode, level, guideVolume, latencyMs]);

  const tap = useCallback(() => handleRef.current?.tap(), []);

  const submitScore = useCallback(
    async (clarity: Score | null) => {
      const sessionId = sessionIdRef.current;
      if (!pending || !phrase || !sessionId || savingRef.current) return;
      savingRef.current = true;
      const now = Date.now();
      const attempt: LocalAttempt = {
        id: crypto.randomUUID(),
        sessionId,
        phraseId: phrase.id,
        step: flow.step,
        support: supportForStep(flow.step),
        rhythm: pending.evaluation.rhythm,
        intonation: pending.evaluation.intonation,
        clarity,
        therapistClarity: null,
        hasRecording: pending.recording !== null,
        createdAt: now,
        therapistNote: null,
        reviewedAt: null,
        recordingPath: null,
        acoustic: pending.evaluation.acoustic,
        updatedAt: now,
        syncedInsertAt: null,
        syncedAt: null,
      };
      const rec = pending.recording;
      await saveAttempt(
        store,
        attempt,
        rec
          ? {
              blob: rec.blob,
              mimeType: rec.mimeType,
              ext: rec.ext,
              durationMs: rec.durationMs,
            }
          : undefined,
      );
      setPending(null);
      savingRef.current = false;
      dispatchRaw({ type: "score-done" });
    },
    [pending, phrase, flow.step, store],
  );

  // Rating is only requested on the unaided steps; guided turns are scored automatically.
  const needsCaregiver = flow.status === "scoring" && flow.step >= 4;
  useEffect(() => {
    if (flow.status === "scoring" && flow.step < 4 && pending) void submitScore(null);
  }, [flow.status, flow.step, pending, submitScore]);

  // A turn, a recording or a rating is in progress: rest reminders wait until it is over.
  const setBusy = useActivityStore((s) => s.setBusy);
  const turnInProgress = flow.status === "playing" || flow.status === "scoring";
  useEffect(() => {
    setBusy(turnInProgress);
    return () => setBusy(false);
  }, [turnInProgress, setBusy]);

  const speakQuestion = useCallback(
    (text: string) => {
      void tts.speak(text, { rate: 0.8 }).catch(() => undefined);
    },
    [tts],
  );

  return {
    flow,
    role,
    phrase,
    plan,
    activeSyllable,
    mood,
    micMissing,
    audioError,
    timeUp,
    result,
    needsCaregiver,
    pendingRecording: pending?.recording?.blob ?? null,
    pendingAcoustic: pending?.evaluation.acoustic ?? null,
    actions: {
      begin,
      play,
      tap,
      submitScore,
      speakQuestion,
      repeat: () => {
        setPending(null);
        dispatch({ type: "repeat-step" });
      },
      skip: () => dispatch({ type: "skip-step" }),
      finishNow: () => {
        handleRef.current?.cancel();
        dispatch({ type: "stop" });
      },
      dismissTimeUp: () => setTimeUp(false),
    },
  };
}
