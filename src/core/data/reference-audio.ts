import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/types/database.types";

/** Voice clips published in the database; values are full public URLs. */
export interface RemoteVoice {
  /** Spoken text (phrases and prompts) → clip URL. */
  clips: Record<string, string>;
  /** Sung syllable → low and high clip URLs. */
  syllables: Record<string, { low?: string; high?: string }>;
}

const rowSchema = z.object({
  content_key: z.string(),
  kind: z.string(),
  storage_path: z.string(),
  version: z.number(),
});
export type ReferenceAudioRow = z.infer<typeof rowSchema>;

const remoteVoiceSchema = z.object({
  clips: z.record(z.string(), z.string()),
  syllables: z.record(
    z.string(),
    z.object({ low: z.string().optional(), high: z.string().optional() }),
  ),
});

/** The newest published version of each clip wins; unknown kinds are ignored. */
export function buildRemoteVoice(
  rows: readonly ReferenceAudioRow[],
  urlFor: (storagePath: string) => string,
): RemoteVoice {
  const newest = new Map<string, ReferenceAudioRow>();
  for (const row of rows) {
    const id = `${row.kind}\u0000${row.content_key}`;
    const current = newest.get(id);
    if (!current || row.version > current.version) newest.set(id, row);
  }

  const voice: RemoteVoice = { clips: {}, syllables: {} };
  for (const row of newest.values()) {
    const url = urlFor(row.storage_path);
    if (row.kind === "speak" || row.kind === "prompt") {
      voice.clips[row.content_key.trim()] = url;
    } else if (row.kind === "syllable_low" || row.kind === "syllable_high") {
      const key = row.content_key.toLowerCase();
      const entry = (voice.syllables[key] ??= {});
      if (row.kind === "syllable_low") entry.low = url;
      else entry.high = url;
    }
  }
  return voice;
}

export async function fetchRemoteVoice(
  client: SupabaseClient<Database>,
): Promise<RemoteVoice> {
  const { data, error } = await client
    .from("reference_audio")
    .select("content_key, kind, storage_path, version")
    .eq("status", "published")
    .eq("language", "id-ID")
    .limit(2000);
  if (error) throw new Error(error.message);
  const bucket = client.storage.from("reference-audio");
  return buildRemoteVoice(
    z.array(rowSchema).parse(data ?? []),
    (path) => bucket.getPublicUrl(path).data.publicUrl,
  );
}

const CACHE_KEY = "lantun.voice.v1";

/** A reviewed demonstration of how a phrase or syllable is articulated. */
export interface ArticulationMedia {
  type: "video" | "image";
  url: string;
  alt: string;
  caption: string | null;
}

const mediaRowSchema = z.object({
  content_key: z.string(),
  media_type: z.enum(["video", "image"]),
  storage_path: z.string(),
  alt_text: z.string(),
  caption_text: z.string().nullable(),
  updated_at: z.string(),
});
export type ArticulationRow = z.infer<typeof mediaRowSchema>;

const mediaMapSchema = z.record(
  z.string(),
  z.object({
    type: z.enum(["video", "image"]),
    url: z.string(),
    alt: z.string(),
    caption: z.string().nullable(),
  }),
);

/** Content key (phrase id) → media; when several exist the most recently updated wins. */
export function buildArticulationMap(
  rows: readonly ArticulationRow[],
  urlFor: (storagePath: string) => string,
): Record<string, ArticulationMedia> {
  const newest = new Map<string, ArticulationRow>();
  for (const row of rows) {
    const current = newest.get(row.content_key);
    if (!current || row.updated_at > current.updated_at) newest.set(row.content_key, row);
  }
  const result: Record<string, ArticulationMedia> = {};
  for (const [key, row] of newest) {
    result[key] = {
      type: row.media_type,
      url: urlFor(row.storage_path),
      alt: row.alt_text,
      caption: row.caption_text,
    };
  }
  return result;
}

export async function fetchArticulationMedia(
  client: SupabaseClient<Database>,
): Promise<Record<string, ArticulationMedia>> {
  const { data, error } = await client
    .from("articulation_media")
    .select("content_key, media_type, storage_path, alt_text, caption_text, updated_at")
    .eq("status", "published")
    .limit(1000);
  if (error) throw new Error(error.message);
  const bucket = client.storage.from("content-media");
  return buildArticulationMap(
    z.array(mediaRowSchema).parse(data ?? []),
    (path) => bucket.getPublicUrl(path).data.publicUrl,
  );
}

const MEDIA_CACHE_KEY = "lantun.articulation.v1";

export function loadCachedArticulation(
  storage: Pick<Storage, "getItem"> = localStorage,
): Record<string, ArticulationMedia> | null {
  try {
    const raw = storage.getItem(MEDIA_CACHE_KEY);
    return raw ? mediaMapSchema.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveCachedArticulation(
  media: Record<string, ArticulationMedia>,
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  try {
    storage.setItem(MEDIA_CACHE_KEY, JSON.stringify(media));
  } catch {
    // Storage may be full or blocked; the media still loads online.
  }
}

/** Last voice list that loaded, so published clips still work offline. */
export function loadCachedVoice(
  storage: Pick<Storage, "getItem"> = localStorage,
): RemoteVoice | null {
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return null;
    return remoteVoiceSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveCachedVoice(
  voice: RemoteVoice,
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  try {
    storage.setItem(CACHE_KEY, JSON.stringify(voice));
  } catch {
    // Storage may be full or blocked; the voice still works online.
  }
}
