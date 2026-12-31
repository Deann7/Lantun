import { describe, expect, it, vi } from "vitest";

import type { LantunStore, LocalAttempt } from "@/core/data";

import { saveAttempt } from "./save-attempt";

const attempt = { id: "a1", hasRecording: true } as LocalAttempt;
const recording = {
  blob: new Blob(["x"]),
  mimeType: "audio/webm" as const,
  ext: "webm" as const,
  durationMs: 900,
};

const storeWith = (add: ReturnType<typeof vi.fn>) =>
  ({ attempts: { add } }) as unknown as LantunStore;

describe("saveAttempt", () => {
  it("saves normally", async () => {
    const add = vi.fn().mockResolvedValue(undefined);
    expect(await saveAttempt(storeWith(add), attempt, recording)).toBe("saved");
    expect(add).toHaveBeenCalledWith(attempt, recording);
  });

  it("keeps the scores when the recording cannot be stored", async () => {
    const add = vi
      .fn()
      .mockRejectedValueOnce(new Error("quota"))
      .mockResolvedValue(undefined);
    expect(await saveAttempt(storeWith(add), attempt, recording)).toBe(
      "saved-without-recording",
    );
    expect(add).toHaveBeenLastCalledWith({ ...attempt, hasRecording: false });
  });

  it("reports failure instead of throwing", async () => {
    const add = vi.fn().mockRejectedValue(new Error("down"));
    expect(await saveAttempt(storeWith(add), attempt, undefined)).toBe("failed");
    expect(await saveAttempt(storeWith(add), attempt, recording)).toBe("failed");
  });
});
