import { describe, expect, it } from "vitest";

import {
  type ArticulationRow,
  buildArticulationMap,
  buildRemoteVoice,
  loadCachedVoice,
  type ReferenceAudioRow,
  saveCachedVoice,
} from "./reference-audio";

const row = (over: Partial<ReferenceAudioRow>): ReferenceAudioRow => ({
  content_key: "Halo",
  kind: "speak",
  storage_path: "kiki/halo-v1.mp3",
  version: 1,
  ...over,
});
const urlFor = (path: string) => `https://cdn.test/${path}`;

describe("buildRemoteVoice", () => {
  it("maps spoken text, prompts and sung syllables to full URLs", () => {
    const voice = buildRemoteVoice(
      [
        row({}),
        row({
          content_key: "Apa yang Anda butuhkan sekarang?",
          kind: "prompt",
          storage_path: "kiki/q.mp3",
        }),
        row({ content_key: "HA", kind: "syllable_low", storage_path: "kiki/ha-low.mp3" }),
        row({
          content_key: "ha",
          kind: "syllable_high",
          storage_path: "kiki/ha-high.mp3",
        }),
      ],
      urlFor,
    );
    expect(voice.clips).toEqual({
      Halo: "https://cdn.test/kiki/halo-v1.mp3",
      "Apa yang Anda butuhkan sekarang?": "https://cdn.test/kiki/q.mp3",
    });
    expect(voice.syllables).toEqual({
      ha: {
        low: "https://cdn.test/kiki/ha-low.mp3",
        high: "https://cdn.test/kiki/ha-high.mp3",
      },
    });
  });

  it("uses the newest version and ignores unknown kinds", () => {
    const voice = buildRemoteVoice(
      [
        row({ version: 2, storage_path: "kiki/halo-v2.mp3" }),
        row({ version: 1, storage_path: "kiki/halo-v1.mp3" }),
        row({
          kind: "rhythm",
          content_key: "Minum",
          storage_path: "kiki/minum-rhythm.mp3",
        }),
      ],
      urlFor,
    );
    expect(voice.clips).toEqual({ Halo: "https://cdn.test/kiki/halo-v2.mp3" });
    expect(voice.syllables).toEqual({});
  });
});

describe("buildArticulationMap", () => {
  const media = (over: Partial<ArticulationRow>): ArticulationRow => ({
    content_key: "a-halo",
    media_type: "video",
    storage_path: "articulation/a-halo.mp4",
    alt_text: "Mulut mengucapkan halo",
    caption_text: null,
    updated_at: "2026-01-01T00:00:00Z",
    ...over,
  });

  it("maps phrase ids to media and keeps the most recent one", () => {
    const map = buildArticulationMap(
      [
        media({}),
        media({
          storage_path: "articulation/a-halo-v2.mp4",
          updated_at: "2026-02-01T00:00:00Z",
        }),
        media({
          content_key: "a-minum",
          media_type: "image",
          storage_path: "articulation/m.png",
          caption_text: "Bibir menutup",
        }),
      ],
      urlFor,
    );
    expect(map["a-halo"]).toEqual({
      type: "video",
      url: "https://cdn.test/articulation/a-halo-v2.mp4",
      alt: "Mulut mengucapkan halo",
      caption: null,
    });
    expect(map["a-minum"]).toMatchObject({ type: "image", caption: "Bibir menutup" });
  });
});

describe("voice cache", () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  };

  it("round-trips a voice and rejects a broken cache", () => {
    const storage = memory();
    const voice = {
      clips: { Halo: "https://cdn.test/a.mp3" },
      syllables: { ha: { low: "https://cdn.test/b.mp3" } },
    };
    saveCachedVoice(voice, storage);
    expect(loadCachedVoice(storage)).toEqual(voice);

    storage.setItem("lantun.voice.v1", "{not json");
    expect(loadCachedVoice(storage)).toBeNull();
  });
});
