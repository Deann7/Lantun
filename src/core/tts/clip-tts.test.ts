import { describe, expect, it } from "vitest";

import { type AudioLike, ClipTTS } from "./clip-tts";
import { NullTTS } from "./null-tts";

class FakeAudio implements AudioLike {
  currentTime = 0;
  onended: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  paused = false;
  constructor(
    public src: string,
    private readonly mode: "end" | "hang" | "reject",
  ) {}
  play(): Promise<void> {
    if (this.mode === "reject") return Promise.reject(new Error("blocked"));
    if (this.mode === "end") queueMicrotask(() => this.onended?.(new Event("ended")));
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

const make = (mode: "end" | "hang" | "reject") => {
  const fallback = new NullTTS();
  const created: FakeAudio[] = [];
  const tts = new ClipTTS({
    clips: { Halo: "abc.mp3" },
    baseUrl: "/voice/kiki",
    fallback,
    createAudio: (src) => {
      const audio = new FakeAudio(src, mode);
      created.push(audio);
      return audio;
    },
  });
  return { tts, fallback, created };
};

describe("ClipTTS", () => {
  it("plays the recorded clip for known text", async () => {
    const { tts, fallback, created } = make("end");
    await tts.speak(" Halo ");
    expect(created[0]?.src).toBe("/voice/kiki/abc.mp3");
    expect(fallback.calls).toHaveLength(0);
  });

  it("plays a full URL as it is and lets added clips replace bundled ones", async () => {
    const { tts, created } = make("end");
    tts.addClips({ Halo: "https://cdn.test/kiki/halo.mp3" });
    await tts.speak("Halo");
    expect(created[0]?.src).toBe("https://cdn.test/kiki/halo.mp3");
  });

  it("uses the fallback voice for text without a clip", async () => {
    const { tts, fallback, created } = make("end");
    await tts.speak("Teks lain");
    expect(created).toHaveLength(0);
    expect(fallback.calls.map((c) => c.text)).toEqual(["Teks lain"]);
  });

  it("falls back when the clip cannot play", async () => {
    const { tts, fallback } = make("reject");
    await tts.speak("Halo");
    expect(fallback.calls.map((c) => c.text)).toEqual(["Halo"]);
  });

  it("cancel stops the clip and settles the pending speak", async () => {
    const { tts, created } = make("hang");
    const done = tts.speak("Halo");
    await Promise.resolve();
    tts.cancel();
    await done;
    expect(created[0]?.paused).toBe(true);
  });
});
