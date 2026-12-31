import type { QuestProgress } from "@/core/domain";

import type {
  CachedPost,
  CachedPostDetail,
  CommunitySection,
  LocalAttempt,
  LocalBoardItem,
  LocalFeedback,
  LocalLevelChange,
  LocalProfile,
  LocalRecording,
  LocalSession,
} from "./types";

/** Finished journey quests. Saving a quest again replaces its earlier completion. */
export interface QuestProgressRepository {
  list(): Promise<QuestProgress[]>;
  save(progress: QuestProgress): Promise<void>;
}

/** Therapist feedback pulled from the server; read-only on this device. */
export interface FeedbackRepository {
  /** Newest first. */
  list(): Promise<LocalFeedback[]>;
  addMany(items: readonly LocalFeedback[]): Promise<void>;
}

export interface ProfileRepository {
  get(): Promise<LocalProfile | null>;
  save(profile: LocalProfile): Promise<void>;
  update(patch: Partial<Omit<LocalProfile, "id">>): Promise<void>;
}

export interface SessionRepository {
  create(session: LocalSession): Promise<void>;
  update(
    id: string,
    patch: Partial<Omit<LocalSession, "id" | "startedAt">>,
  ): Promise<void>;
  get(id: string): Promise<LocalSession | undefined>;
  /** Oldest first. */
  list(): Promise<LocalSession[]>;
}

export interface AttemptRepository {
  add(
    attempt: LocalAttempt,
    recording?: Omit<LocalRecording, "attemptId" | "uploadedAt">,
  ): Promise<void>;
  update(
    id: string,
    patch: Partial<Omit<LocalAttempt, "id" | "sessionId" | "phraseId">>,
  ): Promise<void>;
  listBySession(sessionId: string): Promise<LocalAttempt[]>;
  listAll(): Promise<LocalAttempt[]>;
  getRecording(attemptId: string): Promise<LocalRecording | undefined>;
  markRecordingUploaded(attemptId: string, at: number): Promise<void>;
}

export interface BoardRepository {
  list(): Promise<LocalBoardItem[]>;
  replaceAll(items: readonly LocalBoardItem[]): Promise<void>;
}

export interface LevelHistoryRepository {
  add(change: LocalLevelChange): Promise<void>;
  update(id: string, patch: Partial<Omit<LocalLevelChange, "id">>): Promise<void>;
  list(): Promise<LocalLevelChange[]>;
}

/** Offline copy of the published feed and of the posts the user opened. */
export interface CommunityCacheRepository {
  listFeed(section: CommunitySection): Promise<CachedPost[]>;
  replaceFeed(section: CommunitySection, posts: readonly CachedPost[]): Promise<void>;
  getDetail(id: string): Promise<CachedPostDetail | undefined>;
  putDetail(detail: CachedPostDetail): Promise<void>;
}

export interface LantunStore {
  profile: ProfileRepository;
  sessions: SessionRepository;
  attempts: AttemptRepository;
  board: BoardRepository;
  levelHistory: LevelHistoryRepository;
  quests: QuestProgressRepository;
  feedback: FeedbackRepository;
  community: CommunityCacheRepository;
  /** Notifies after any write so views can refresh. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Deletes all data stored on this device. */
  clearAll(): Promise<void>;
}
