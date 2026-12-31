import type {
  AcousticMetrics,
  AttemptRecord,
  Level,
  Mood,
  TrainingMode,
} from "@/core/domain";

export interface LocalProfile {
  id: "me";
  /** Alias only: real names are never stored. */
  alias: string;
  birthYear: number | null;
  level: Level;
  mode: TrainingMode;
  favoriteGenres: string[];
  favoriteArtists: string[];
  /** Result of the caregiver comprehension screening; null = not answered. */
  screeningPassed: boolean | null;
  onboardedAt: number;
  /** Set once the profile has been created on the server (Mode Terpantau). */
  remotePatientId: string | null;
  /** Plan (level and mode) as last agreed with the server; detects therapist changes. */
  syncedPlan: { level: Level; mode: TrainingMode } | null;
  /** Highest journey day opened by hand (caregiver or therapist); 0 = none. */
  journeyUnlockedDay?: number;
  /** When the caregiver agreed to store recordings on the server; absent or null = no consent. */
  recordingConsentAt?: number | null;
  updatedAt: number;
}

export interface LocalSession {
  id: string;
  mode: TrainingMode;
  level: Level;
  songId: string | null;
  phraseId: string | null;
  /** Journey quest this session belongs to, and the day it sits on. */
  questId?: string | null;
  journeyDay?: number | null;
  mood: Mood | null;
  startedAt: number;
  endedAt: number | null;
  scorePct: number | null;
  latencyMs: number;
  updatedAt: number;
  syncedInsertAt: number | null;
  syncedAt: number | null;
}

export interface LocalAttempt extends AttemptRecord {
  therapistNote: string | null;
  reviewedAt: number | null;
  recordingPath: string | null;
  /** Experimental acoustic measures; never a clinical score. */
  acoustic?: AcousticMetrics | null;
  updatedAt: number;
  syncedInsertAt: number | null;
  syncedAt: number | null;
}

export interface LocalRecording {
  attemptId: string;
  blob: Blob;
  mimeType: "audio/webm" | "audio/mp4";
  ext: "webm" | "mp4";
  durationMs: number;
  uploadedAt: number | null;
}

export interface LocalLevelChange {
  id: string;
  fromLevel: Level;
  toLevel: Level;
  reason: "auto_up" | "auto_down" | "therapist";
  createdAt: number;
  syncedAt: number | null;
}

export interface LocalBoardItem {
  phraseId: string;
  bestAttemptId: string | null;
  pinned: boolean;
  sortOrder: number;
}

export interface LocalFeedback {
  id: string;
  body: string;
  attemptId: string | null;
  questId: string | null;
  recommendedQuestIds: string[];
  createdAt: number;
}

export type CommunitySection = "cerita" | "ilmu";

/** A published post kept on this device so it can still be listened to offline. */
export interface CachedPost {
  id: string;
  section: CommunitySection;
  title: string;
  body: string;
  authorAlias: string;
  isSample: boolean;
  isVerifiedProfessional: boolean;
  replyCount: number;
  publishedAt: string | null;
  cachedAt: number;
}

export interface CachedReply {
  id: string;
  postId: string;
  authorAlias: string;
  body: string;
  createdAt: string;
  isVerifiedProfessional: boolean;
}

export interface CachedPostDetail {
  id: string;
  post: CachedPost;
  replies: CachedReply[];
  cachedAt: number;
}
