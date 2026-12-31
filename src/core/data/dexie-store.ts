import Dexie, { type Table } from "dexie";

import type { QuestProgress } from "@/core/domain";

import type { LantunStore } from "./repositories";
import type {
  CachedPost,
  CachedPostDetail,
  LocalAttempt,
  LocalBoardItem,
  LocalFeedback,
  LocalLevelChange,
  LocalProfile,
  LocalRecording,
  LocalSession,
} from "./types";

export const DB_NAME = "lantun";

class LantunDb extends Dexie {
  profile!: Table<LocalProfile, string>;
  sessions!: Table<LocalSession, string>;
  attempts!: Table<LocalAttempt, string>;
  recordings!: Table<LocalRecording, string>;
  board!: Table<LocalBoardItem, string>;
  levelHistory!: Table<LocalLevelChange, string>;
  communityFeed!: Table<CachedPost, string>;
  communityDetail!: Table<CachedPostDetail, string>;
  questProgress!: Table<QuestProgress, string>;
  feedback!: Table<LocalFeedback, string>;

  constructor(name: string) {
    super(name);
    const v1 = {
      profile: "id",
      sessions: "id, startedAt",
      attempts: "id, sessionId, phraseId, createdAt",
      recordings: "attemptId",
      board: "phraseId",
      levelHistory: "id, createdAt",
    };
    this.version(1).stores(v1);
    this.version(2).stores({
      ...v1,
      communityFeed: "id, section",
      communityDetail: "id",
    });
    this.version(3).stores({
      ...v1,
      communityFeed: "id, section",
      communityDetail: "id",
      questProgress: "questId",
    });
    this.version(4).stores({
      ...v1,
      communityFeed: "id, section",
      communityDetail: "id",
      questProgress: "questId",
      feedback: "id, createdAt",
    });
  }
}

export function createDexieStore(name: string = DB_NAME): LantunStore {
  const db = new LantunDb(name);
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());

  const write = async <T>(fn: () => Promise<T>): Promise<T> => {
    const result = await fn();
    notify();
    return result;
  };

  return {
    profile: {
      get: async () => (await db.profile.get("me")) ?? null,
      save: (profile) => write(() => db.profile.put(profile)).then(() => undefined),
      update: (patch) =>
        write(async () => {
          await db.profile.update("me", { updatedAt: Date.now(), ...patch });
        }),
    },
    sessions: {
      create: (session) => write(() => db.sessions.put(session)).then(() => undefined),
      update: (id, patch) =>
        write(async () => {
          await db.sessions.update(id, { updatedAt: Date.now(), ...patch });
        }),
      get: (id) => db.sessions.get(id),
      list: () => db.sessions.orderBy("startedAt").toArray(),
    },
    attempts: {
      add: (attempt, recording) =>
        write(() =>
          db.transaction("rw", db.attempts, db.recordings, async () => {
            await db.attempts.put(attempt);
            if (recording) {
              await db.recordings.put({
                ...recording,
                attemptId: attempt.id,
                uploadedAt: null,
              });
            }
          }),
        ),
      update: (id, patch) =>
        write(async () => {
          await db.attempts.update(id, { updatedAt: Date.now(), ...patch });
        }),
      listBySession: (sessionId) =>
        db.attempts.where("sessionId").equals(sessionId).sortBy("createdAt"),
      listAll: () => db.attempts.orderBy("createdAt").toArray(),
      getRecording: (attemptId) => db.recordings.get(attemptId),
      markRecordingUploaded: (attemptId, at) =>
        write(async () => {
          await db.recordings.update(attemptId, { uploadedAt: at });
        }),
    },
    board: {
      list: () => db.board.orderBy("phraseId").toArray(),
      replaceAll: (items) =>
        write(() =>
          db.transaction("rw", db.board, async () => {
            await db.board.clear();
            await db.board.bulkPut([...items]);
          }),
        ),
    },
    levelHistory: {
      add: (change) => write(() => db.levelHistory.put(change)).then(() => undefined),
      update: (id, patch) =>
        write(async () => {
          await db.levelHistory.update(id, patch);
        }),
      list: () => db.levelHistory.orderBy("createdAt").toArray(),
    },
    quests: {
      list: () => db.questProgress.toArray(),
      save: (progress) =>
        write(() => db.questProgress.put(progress)).then(() => undefined),
    },
    feedback: {
      list: () => db.feedback.orderBy("createdAt").reverse().toArray(),
      addMany: (items) =>
        write(() => db.feedback.bulkPut([...items])).then(() => undefined),
    },
    community: {
      listFeed: (section) =>
        db.communityFeed
          .where("section")
          .equals(section)
          .toArray()
          .then((rows) =>
            rows.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "")),
          ),
      replaceFeed: (section, posts) =>
        db.transaction("rw", db.communityFeed, async () => {
          await db.communityFeed.where("section").equals(section).delete();
          await db.communityFeed.bulkPut([...posts]);
        }),
      getDetail: (id) => db.communityDetail.get(id),
      putDetail: (detail) => db.communityDetail.put(detail).then(() => undefined),
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    clearAll: () =>
      write(() =>
        db.transaction(
          "rw",
          [
            db.profile,
            db.sessions,
            db.attempts,
            db.recordings,
            db.board,
            db.levelHistory,
            db.communityFeed,
            db.communityDetail,
            db.questProgress,
            db.feedback,
          ],
          async () => {
            await Promise.all([
              db.profile.clear(),
              db.sessions.clear(),
              db.attempts.clear(),
              db.recordings.clear(),
              db.board.clear(),
              db.levelHistory.clear(),
              db.communityFeed.clear(),
              db.communityDetail.clear(),
              db.questProgress.clear(),
              db.feedback.clear(),
            ]);
          },
        ),
      ),
  };
}
