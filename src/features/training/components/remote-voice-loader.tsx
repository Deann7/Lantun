"use client";

import { useEffect } from "react";

import { applyRemoteSyllables } from "@/content";
import { isSupabaseConfigured } from "@/core/config/env";
import {
  type ArticulationMedia,
  fetchArticulationMedia,
  fetchRemoteVoice,
  loadCachedArticulation,
  loadCachedVoice,
  type RemoteVoice,
  saveCachedArticulation,
  saveCachedVoice,
} from "@/core/data";
import { ClipTTS, useTts } from "@/core/tts";
import { getBrowserClient } from "@/features/auth";

import { useArticulationStore } from "../lib/articulation-store";

/**
 * Loads what is published in the database: Kiki's voice clips (human or AI, played instead of the
 * bundled ones) and mouth-articulation demonstrations. The last lists that loaded are cached, and
 * everything falls back to the bundled clips (and to no demonstration) when offline.
 */
export function RemoteVoiceLoader() {
  const tts = useTts();

  useEffect(() => {
    const applyVoice = (voice: RemoteVoice) => {
      if (tts instanceof ClipTTS) tts.addClips(voice.clips);
      applyRemoteSyllables(voice.syllables);
    };
    const { setMedia } = useArticulationStore.getState();
    const applyMedia = (media: Record<string, ArticulationMedia>) => setMedia(media);

    const cachedVoice = loadCachedVoice();
    if (cachedVoice) applyVoice(cachedVoice);
    const cachedMedia = loadCachedArticulation();
    if (cachedMedia) applyMedia(cachedMedia);
    if (!isSupabaseConfigured()) return;

    let active = true;
    const client = getBrowserClient();
    fetchRemoteVoice(client)
      .then((voice) => {
        if (!active) return;
        applyVoice(voice);
        saveCachedVoice(voice);
      })
      .catch(() => undefined);
    fetchArticulationMedia(client)
      .then((media) => {
        if (!active) return;
        applyMedia(media);
        saveCachedArticulation(media);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [tts]);

  return null;
}
