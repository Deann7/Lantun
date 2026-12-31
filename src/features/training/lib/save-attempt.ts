import type { LantunStore, LocalAttempt, LocalRecording } from "@/core/data";

export type SaveAttemptOutcome = "saved" | "saved-without-recording" | "failed";

type RecordingInput = Omit<LocalRecording, "attemptId" | "uploadedAt">;

/**
 * Stores an attempt. If the recording cannot be stored (e.g. the device is out of space) the
 * scores are kept without it, so a full disk never blocks the session.
 */
export async function saveAttempt(
  store: LantunStore,
  attempt: LocalAttempt,
  recording: RecordingInput | undefined,
): Promise<SaveAttemptOutcome> {
  try {
    await store.attempts.add(attempt, recording);
    return "saved";
  } catch {
    if (!recording) return "failed";
  }
  try {
    await store.attempts.add({ ...attempt, hasRecording: false });
    return "saved-without-recording";
  } catch {
    return "failed";
  }
}
